// Mencari kata di tabel words berdasarkan (text, reading), dan menyiapkan kata
// baru dari JMdict kalau belum ada. Dipakai saat admin menyimpan cerita.
//
// Dibagi dua langkah supaya transaksi database tetap pendek:
//   prepare() — di LUAR transaksi: cari kata, ambil JMdict, terjemahkan (DeepL)
//   insert()  — di DALAM transaksi: masukkan kata baru + word_forms

import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { toRomaji } from "wanakana";
import { translateJaToId } from "../../lib/deepl.js";

export type WordRequest = {
  text: string; // bentuk kamus
  reading: string; // bacaan bentuk kamus
  create: boolean; // false = hanya ditautkan kalau sudah ada (partikel dsb.)
  context: string; // kalimat tempat kata muncul, untuk konteks DeepL
};

type Conjugation = {
  class: string;
  forms: Record<string, string>;
  display_forms: Record<string, string>;
};

type FormRow = {
  formType: string;
  form: string;
  reading: string;
  romaji: string;
  orderNo: number | null;
};

export type NewWord = {
  text: string;
  reading: string;
  romaji: string;
  pos: string | null;
  jmdictId: number;
  meaning: string | null;
  meaningSource: "deepl" | null;
  forms: FormRow[];
};

export type PreparedWords = {
  existing: Map<string, number>; // key → words.id
  toCreate: NewWord[];
  notInDict: { text: string; reading: string }[]; // tidak ada di JMdict, perlu diisi manual
};

export const wordKey = (text: string, reading: string) =>
  `${text}\u0000${reading}`;

const SURU_JMDICT_ID = 1157170;

// Bentuk yang ditampilkan di aplikasi, sesuai urutan. Bentuk lain tetap disimpan
// dengan order_no null (berguna untuk mengenali kata di cerita).
const DISPLAY_ORDER: Record<"verb" | "adj-i" | "adj-na", string[]> = {
  verb: [
    "polite_nonpast",
    "polite_negative",
    "polite_past",
    "polite_past_negative",
    "te_form",
    "nai_form",
    "ta_form",
  ],
  "adj-i": ["negative", "past", "past_negative", "te_form"],
  "adj-na": [
    "polite_nonpast",
    "polite_negative",
    "polite_past",
    "te_form",
    "attributive",
  ],
};

function displayGroup(cls: string): keyof typeof DISPLAY_ORDER | null {
  if (cls.startsWith("v")) return "verb";
  if (cls === "adj-i" || cls === "adj-ix") return "adj-i";
  if (cls === "adj-na") return "adj-na";
  return null;
}

// Bentuk dari tabel jkindrix. `prefix` dipakai untuk kata benda + する
// (残業 + します → 残業します), dengan tabel milik する.
function buildForms(
  conj: Conjugation,
  prefix?: { text: string; reading: string },
  kanaOnly = false, // kata ditulis kana saja (くださる): bentuknya juga kana, bukan 下さいます
): FormRow[] {
  const group = displayGroup(conj.class);
  const order = group ? DISPLAY_ORDER[group] : [];
  const rows: FormRow[] = [];
  for (const [formType, kana] of Object.entries(conj.forms)) {
    if (formType === "dictionary") continue;
    let form = kanaOnly ? kana : (conj.display_forms[formType] ?? kana);
    // 来る: tabel jkindrix menulis bentuknya dengan kana (きます) → 来ます
    if (
      conj.class === "vk" &&
      !prefix &&
      !kanaOnly &&
      /^[\u3040-\u309f]/.test(form)
    )
      form = `来${form.slice(1)}`;
    const reading = prefix ? prefix.reading + kana : kana;
    if (prefix) form = prefix.text + form;
    const idx = order.indexOf(formType);
    rows.push({
      formType,
      form,
      reading,
      romaji: toRomaji(reading),
      orderNo: idx === -1 ? null : idx + 1,
    });
  }
  return rows;
}

type ExistingRow = { id: number; text: string; reading: string };
type DictRow = {
  text: string;
  reading: string;
  id: number;
  sense: { partOfSpeech?: string[] }[];
  conjugation: Conjugation | null;
};

export function createWordResolver(app: FastifyInstance) {
  return {
    async prepare(requests: WordRequest[]): Promise<PreparedWords> {
      // Satu permintaan per kata unik; konteks diambil dari kemunculan pertama.
      const unique = new Map<string, WordRequest>();
      for (const r of requests) {
        const k = wordKey(r.text, r.reading);
        const prev = unique.get(k);
        if (!prev) unique.set(k, { ...r });
        else if (r.create) prev.create = true;
      }
      const all = [...unique.values()];

      const existing = new Map<string, number>();
      if (all.length > 0) {
        const { rows } = await app.pg.query<ExistingRow>(
          `SELECT w.id, w.text, w.furigana AS reading
           FROM words w
           JOIN unnest($1::text[], $2::text[]) AS k(text, reading)
             ON w.text = k.text AND w.furigana = k.reading`,
          [all.map((r) => r.text), all.map((r) => r.reading)],
        );
        for (const row of rows)
          existing.set(wordKey(row.text, row.reading), row.id);
      }

      const missing = all.filter(
        (r) => r.create && !existing.has(wordKey(r.text, r.reading)),
      );
      if (missing.length === 0)
        return { existing, toCreate: [], notInDict: [] };

      // Cari di JMdict. Kalau satu (text, reading) cocok ke beberapa entri, utamakan
      // entri yang tulisan/bacaan UTAMA-nya sama (この → 此の "ini", bukan 九 yang
      // kebetulan punya bacaan langka この), lalu yang umum (common), lalu id terkecil.
      const { rows: dictRows } = await app.pg.query<DictRow>(
        `SELECT DISTINCT ON (k.text, k.reading) k.text, k.reading, e.id, e.sense, e.conjugation
         FROM unnest($1::text[], $2::text[]) AS k(text, reading)
         JOIN jmdict_entries e
           ON e.kana @> ARRAY[k.reading] AND (e.kanji @> ARRAY[k.text] OR e.kana @> ARRAY[k.text])
         ORDER BY k.text, k.reading,
           (e.kanji[1] = k.text OR e.kana[1] = k.text) DESC,
           e.kana[1] = k.reading DESC,
           e.common DESC, e.id`,
        [missing.map((r) => r.text), missing.map((r) => r.reading)],
      );
      const dict = new Map(
        dictRows.map((d) => [wordKey(d.text, d.reading), d]),
      );

      // Tabel する untuk kata benda yang bisa jadi kata kerja (残業 → 残業します).
      let suru: Conjugation | null = null;
      if (
        dictRows.some((d) => !d.conjugation && posOf(d).some((p) => p === "vs"))
      ) {
        const { rows } = await app.pg.query<{
          conjugation: Conjugation | null;
        }>("SELECT conjugation FROM jmdict_entries WHERE id = $1", [
          SURU_JMDICT_ID,
        ]);
        suru = rows[0]?.conjugation ?? null;
      }

      const toCreate: NewWord[] = [];
      const notInDict: PreparedWords["notInDict"] = [];
      const contextOf = new Map<string, string>();
      for (const r of missing) {
        const d = dict.get(wordKey(r.text, r.reading));
        if (!d) {
          notInDict.push({ text: r.text, reading: r.reading });
          continue;
        }
        const pos = posOf(d);
        const forms = d.conjugation
          ? buildForms(
              d.conjugation,
              undefined,
              !/[\u4e00-\u9fff々]/.test(r.text),
            )
          : suru && pos.includes("vs")
            ? buildForms(suru, { text: r.text, reading: r.reading })
            : [];
        toCreate.push({
          text: r.text,
          reading: r.reading,
          romaji: toRomaji(r.reading),
          pos: pos.length > 0 ? pos.join(",") : null,
          jmdictId: d.id,
          meaning: null,
          meaningSource: null,
          forms,
        });
        contextOf.set(wordKey(r.text, r.reading), r.context);
      }

      // ===== TERJEMAHAN DEEPL — comment blok ini kalau mau tes tanpa DeepL =====
      // Tanpa blok ini kata baru tetap dibuat, hanya meaning-nya kosong.
      // await translateMeanings(app, toCreate, contextOf);
      // ===== akhir blok DeepL =====

      return { existing, toCreate, notInDict };
    },

    /** Dipanggil di dalam transaksi. Mengembalikan key → words.id untuk semua kata yang dipakai. */
    async insert(
      client: PoolClient,
      prepared: PreparedWords,
    ): Promise<Map<string, number>> {
      const ids = new Map(prepared.existing);
      const words = prepared.toCreate;
      if (words.length === 0) return ids;

      const { rows: inserted } = await client.query<ExistingRow>(
        `INSERT INTO words (text, furigana, romaji, category, meaning, meaning_source, pos, jmdict_id)
         SELECT text, reading, romaji, 'k', meaning, meaning_source, pos, jmdict_id
         FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::int[])
           AS x(text, reading, romaji, meaning, meaning_source, pos, jmdict_id)
         RETURNING id, text, furigana AS reading`,
        [
          words.map((w) => w.text),
          words.map((w) => w.reading),
          words.map((w) => w.romaji),
          words.map((w) => w.meaning),
          words.map((w) => w.meaningSource),
          words.map((w) => w.pos),
          words.map((w) => w.jmdictId),
        ],
      );
      for (const row of inserted)
        ids.set(wordKey(row.text, row.reading), row.id);

      // word_forms hanya untuk kata yang benar-benar baru kita masukkan.
      const forms = inserted.flatMap((row) => {
        const w = words.find(
          (x) => x.text === row.text && x.reading === row.reading,
        );
        return (w?.forms ?? []).map((f) => ({ ...f, wordId: row.id }));
      });
      if (forms.length > 0) {
        await client.query(
          `INSERT INTO word_forms (word_id, form_type, form, romaji, order_no)
           SELECT * FROM unnest($1::int[], $2::text[], $3::text[], $4::text[], $5::smallint[])`,
          [
            forms.map((f) => f.wordId),
            forms.map((f) => f.formType),
            forms.map((f) => f.form),
            forms.map((f) => f.romaji),
            forms.map((f) => f.orderNo),
          ],
        );
      }
      return ids;
    },
  };
}

export type WordResolver = ReturnType<typeof createWordResolver>;

function posOf(d: DictRow): string[] {
  return d.sense[0]?.partOfSpeech ?? [];
}

// Draf arti dari DeepL, dikelompokkan per kalimat (satu konteks per request).
// Kalau DeepL gagal, kata tetap dibuat dengan meaning kosong dan masuk antrean review.
async function translateMeanings(
  app: FastifyInstance,
  words: NewWord[],
  contextOf: Map<string, string>,
) {
  const byContext = new Map<string, NewWord[]>();
  for (const w of words) {
    const ctx = contextOf.get(wordKey(w.text, w.reading)) ?? "";
    byContext.set(ctx, [...(byContext.get(ctx) ?? []), w]);
  }
  const config = {
    apiKey: app.config.DEEPL_API_KEY,
    apiUrl: app.config.DEEPL_API_URL,
  };
  for (const [context, group] of byContext) {
    try {
      const out = await translateJaToId(
        config,
        group.map((w) => w.text),
        context,
      );
      group.forEach((w, i) => {
        const meaning = out[i]?.trim();
        if (meaning) {
          w.meaning = meaning;
          w.meaningSource = "deepl";
        }
      });
    } catch (err) {
      app.log.warn({ err }, "DeepL gagal, kata baru disimpan tanpa arti");
      return; // jangan coba konteks lain kalau key/kuota bermasalah
    }
  }
}
