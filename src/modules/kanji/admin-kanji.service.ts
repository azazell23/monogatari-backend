import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { translateToId } from "../../lib/deepl.js";
import {
  MAX_NEW_KANJI,
  MIN_NEW_KANJI,
  type AdminKanji,
  type GenerateKanjiResult,
  type KanjiWord,
  type UpdateKanjiBody,
} from "./admin-kanji.schema.js";

type KanjiRow = {
  char: string;
  meaning: string | null;
  meaning_source: string | null;
  story: string | null;
  reading_on_yomi: string | null;
  reading_kun_yomi: string | null;
  note: string | null;
};

type KanjiWordRow = {
  char: string;
  id: number;
  text: string;
  furigana: string | null;
  meaning: string | null;
};

type DictRow = {
  char: string;
  meanings: string[];
  on_yomi: string[];
  kun_yomi: string[];
};

const READING_SEPARATOR = "、";

// 々 (tanda pengulangan) termasuk aksara Han di Unicode, tapi bukan kanji.
const isKanji = (ch: string) => /\p{Script=Han}/u.test(ch) && ch !== "々";

/** Kanji unik dari teks bebas ("食、働" → ["食", "働"]), urutan sesuai ketikan. */
export const parseKanji = (input: string) => [
  ...new Set(Array.from(input).filter(isKanji)),
];

type KanjiDraft = {
  char: string;
  english: string;
  meaning: string | null;
  meaningSource: string | null;
  onYomi: string | null;
  kunYomi: string | null;
};

/** Hasil langkah di luar transaksi. */
export type PreparedKanji = {
  chars: string[];
  existing: Set<string>;
  notInDict: string[];
  drafts: KanjiDraft[];
};

function toAdminKanji(row: KanjiRow, words: KanjiWord[]): AdminKanji {
  return {
    char: row.char,
    meaning: row.meaning,
    meaningSource: row.meaning_source,
    story: row.story,
    readingOnYomi: row.reading_on_yomi,
    readingKunYomi: row.reading_kun_yomi,
    note: row.note,
    words,
  };
}

// Arti Inggris KANJIDIC2 untuk draf: buang penanda seperti "(kokuji)", ambil 3 pertama.
function englishMeaning(meanings: string[]): string {
  return meanings
    .filter((m) => !/^\(.*\)$/.test(m))
    .slice(0, 3)
    .join(", ");
}

export function createKanjiAdminService(app: FastifyInstance) {
  async function findMany(chars: string[]): Promise<AdminKanji[]> {
    if (chars.length === 0) return [];
    const [{ rows: kanjiRows }, { rows: wordRows }] = await Promise.all([
      app.pg.query<KanjiRow>(
        `SELECT char, meaning, meaning_source, story, reading_on_yomi, reading_kun_yomi, note
         FROM kanji WHERE char = ANY($1)`,
        [chars],
      ),
      app.pg.query<KanjiWordRow>(
        `SELECT kw.char, w.id, w.text, w.furigana, w.meaning
         FROM kanji_words kw JOIN words w ON w.id = kw.word_id
         WHERE kw.char = ANY($1)
         ORDER BY length(w.text), w.id`,
        [chars],
      ),
    ]);
    const byChar = new Map(kanjiRows.map((r) => [r.char, r]));
    return chars.flatMap((ch) => {
      const row = byChar.get(ch);
      if (!row) return [];
      const words = wordRows
        .filter((w) => w.char === ch)
        .map(({ id, text, furigana, meaning }) => ({
          id,
          text,
          furigana,
          meaning,
        }));
      return [toAdminKanji(row, words)];
    });
  }

  async function findOne(char: string): Promise<AdminKanji> {
    const [kanji] = await findMany([char]);
    if (!kanji) throw app.httpErrors.notFound(`Kanji ${char} tidak ditemukan`);
    return kanji;
  }

  /**
   * Soal kanji hasil generate (kanji_char terisi): hint = arti kanji. Waktu arti berubah,
   * hint ikut diganti — tapi hanya yang masih kosong atau masih sama dengan arti lama,
   * supaya hint yang sudah ditulis ulang admin tidak tertimpa.
   */
  async function syncKanjiHints(
    char: string,
    oldMeaning: string | null,
    newMeaning: string | null,
  ) {
    await app.pg.query(
      `UPDATE questions SET hint = $3
       WHERE kanji_char = $1 AND (hint IS NULL OR hint = $2)`,
      [char, oldMeaning, newMeaning],
    );
  }

  const api = {
    findMany,

    /**
     * Di LUAR transaksi: cek jumlah, cari kanji yang sudah ada, ambil KANJIDIC2 untuk
     * yang belum, lalu terjemahkan artinya (DeepL).
     */
    async prepare(input: string): Promise<PreparedKanji> {
      const chars = parseKanji(input);
      if (chars.length < MIN_NEW_KANJI)
        throw app.httpErrors.badRequest("Tidak ada kanji di input");
      if (chars.length > MAX_NEW_KANJI) {
        throw app.httpErrors.badRequest(
          `Maksimal ${MAX_NEW_KANJI} kanji, diterima ${chars.length}`,
        );
      }

      const { rows: existingRows } = await app.pg.query<{ char: string }>(
        "SELECT char FROM kanji WHERE char = ANY($1)",
        [chars],
      );
      const existing = new Set(existingRows.map((r) => r.char));
      const missing = chars.filter((c) => !existing.has(c));

      const { rows: dictRows } = await app.pg.query<DictRow>(
        "SELECT char, meanings, on_yomi, kun_yomi FROM kanjidic_entries WHERE char = ANY($1)",
        [missing],
      );
      const notInDict = missing.filter(
        (c) => !dictRows.some((d) => d.char === c),
      );

      const drafts: KanjiDraft[] = dictRows.map((d) => ({
        char: d.char,
        english: englishMeaning(d.meanings),
        meaning: null,
        meaningSource: null,
        onYomi: d.on_yomi.length > 0 ? d.on_yomi.join(READING_SEPARATOR) : null,
        kunYomi:
          d.kun_yomi.length > 0 ? d.kun_yomi.join(READING_SEPARATOR) : null,
      }));

      // ===== TERJEMAHAN DEEPL — comment blok ini kalau mau tes tanpa DeepL =====
      // Tanpa blok ini kanji baru tetap dibuat, hanya meaning-nya kosong.
      // await translateDrafts(app, drafts);
      // ===== akhir blok DeepL =====

      return { chars, existing, notInDict, drafts };
    },

    /**
     * Di DALAM transaksi: kanji baru, lalu tautan ke semua kata yang mengandungnya.
     * Panggil SETELAH kata dari story dimasukkan supaya kata itu ikut tertaut.
     * Kanji yang sudah ada tidak diubah, supaya isian admin tidak tertimpa.
     */
    async insert(client: PoolClient, prepared: PreparedKanji): Promise<void> {
      const { drafts, chars, notInDict } = prepared;
      if (drafts.length > 0) {
        await client.query(
          `INSERT INTO kanji (char, meaning, meaning_source, reading_on_yomi, reading_kun_yomi)
           SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[])
           ON CONFLICT (char) DO NOTHING`,
          [
            drafts.map((d) => d.char),
            drafts.map((d) => d.meaning),
            drafts.map((d) => d.meaningSource),
            drafts.map((d) => d.onYomi),
            drafts.map((d) => d.kunYomi),
          ],
        );
      }
      const linkable = chars.filter((c) => !notInDict.includes(c));
      if (linkable.length > 0) {
        await client.query(
          `INSERT INTO kanji_words (char, word_id)
           SELECT k.char, w.id
           FROM unnest($1::text[]) AS k(char)
           JOIN words w ON strpos(w.text, k.char) > 0
           ON CONFLICT (char, word_id) DO NOTHING`,
          [linkable],
        );
      }
    },

    /** Hasil untuk admin setelah insert (dipanggil setelah transaksi selesai). */
    async result(prepared: PreparedKanji): Promise<GenerateKanjiResult> {
      const kanji = await findMany(
        prepared.chars.filter((c) => !prepared.notInDict.includes(c)),
      );
      return {
        kanji: kanji.map((k) => ({
          ...k,
          isNew: !prepared.existing.has(k.char),
        })),
        notInDict: prepared.notInDict,
      };
    },

    findOne,

    async update(char: string, body: UpdateKanjiBody): Promise<AdminKanji> {
      const before = await findOne(char);
      // meaning diisi admin → sumbernya jadi "human".
      const { rowCount } = await app.pg.query(
        `UPDATE kanji SET
           meaning          = COALESCE($2, meaning),
           meaning_source   = CASE WHEN $2::text IS NULL THEN meaning_source ELSE 'human' END,
           story            = COALESCE($3, story),
           reading_on_yomi  = COALESCE($4, reading_on_yomi),
           reading_kun_yomi = COALESCE($5, reading_kun_yomi),
           note             = COALESCE($6, note)
         WHERE char = $1`,
        [
          char,
          body.meaning ?? null,
          body.story ?? null,
          body.readingOnYomi ?? null,
          body.readingKunYomi ?? null,
          body.note ?? null,
        ],
      );
      if (rowCount === 0)
        throw app.httpErrors.notFound(`Kanji ${char} tidak ditemukan`);
      const after = await findOne(char);
      if (after.meaning !== before.meaning) {
        await syncKanjiHints(char, before.meaning, after.meaning);
      }
      return after;
    },

    /** Tombol verify: arti draf dianggap benar tanpa diubah. */
    async verify(char: string): Promise<AdminKanji> {
      const kanji = await findOne(char);
      if (kanji.meaning === null) {
        throw app.httpErrors.badRequest(
          `Arti kanji ${char} masih kosong, isi dulu sebelum verify`,
        );
      }
      await app.pg.query(
        "UPDATE kanji SET meaning_source = 'human' WHERE char = $1",
        [char],
      );
      return { ...kanji, meaningSource: "human" };
    },

    async remove(char: string): Promise<void> {
      const { rows } = await app.pg.query<{ meeting_id: string }>(
        "SELECT meeting_id FROM meeting_kanji WHERE kanji_char = $1 LIMIT 1",
        [char],
      );
      if (rows[0]) {
        throw app.httpErrors.conflict(
          `Kanji ${char} dipakai di meeting ${rows[0].meeting_id}`,
        );
      }
      // kanji_words dan kanji_parts ikut terhapus (ON DELETE CASCADE).
      const { rowCount } = await app.pg.query(
        "DELETE FROM kanji WHERE char = $1",
        [char],
      );
      if (rowCount === 0)
        throw app.httpErrors.notFound(`Kanji ${char} tidak ditemukan`);
    },

    async addWord(char: string, wordId: number): Promise<AdminKanji> {
      await findOne(char);
      const { rows } = await app.pg.query<{ text: string }>(
        "SELECT text FROM words WHERE id = $1",
        [wordId],
      );
      const word = rows[0];
      if (!word)
        throw app.httpErrors.notFound(`Kata ${wordId} tidak ditemukan`);
      if (!word.text.includes(char)) {
        throw app.httpErrors.badRequest(
          `Kata ${word.text} tidak mengandung kanji ${char}`,
        );
      }
      await app.pg.query(
        "INSERT INTO kanji_words (char, word_id) VALUES ($1, $2) ON CONFLICT (char, word_id) DO NOTHING",
        [char, wordId],
      );
      return findOne(char);
    },

    async removeWord(char: string, wordId: number): Promise<AdminKanji> {
      const { rowCount } = await app.pg.query(
        "DELETE FROM kanji_words WHERE char = $1 AND word_id = $2",
        [char, wordId],
      );
      if (rowCount === 0)
        throw app.httpErrors.notFound(
          `Kata ${wordId} bukan contoh kanji ${char}`,
        );
      return findOne(char);
    },
  };

  return {
    ...api,
    /** Endpoint /admin/kanji/generate: prepare + insert dalam transaksinya sendiri. */
    async generate(input: string): Promise<GenerateKanjiResult> {
      const prepared = await api.prepare(input);
      await app.pg.transact((client) => api.insert(client, prepared));
      return api.result(prepared);
    },
  };
}

export type KanjiAdminService = ReturnType<typeof createKanjiAdminService>;

// Draf arti: Inggris dari KANJIDIC2 → Indonesia. Kalau DeepL gagal, kanji tetap
// dibuat dengan meaning kosong.
async function translateDrafts(
  app: FastifyInstance,
  drafts: {
    english: string;
    meaning: string | null;
    meaningSource: string | null;
  }[],
) {
  const todo = drafts.filter((d) => d.english);
  if (todo.length === 0) return;
  try {
    const out = await translateToId(
      { apiKey: app.config.DEEPL_API_KEY, apiUrl: app.config.DEEPL_API_URL },
      todo.map((d) => d.english),
      { source: "EN" },
    );
    todo.forEach((d, i) => {
      const meaning = out[i]?.trim();
      if (meaning) {
        d.meaning = meaning;
        d.meaningSource = "deepl";
      }
    });
  } catch (err) {
    app.log.warn({ err }, "DeepL gagal, kanji baru disimpan tanpa arti");
  }
}
