import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import type {
  AdminQuestion,
  AdminQuestionSet,
  QuestionInput,
} from "./admin-question.schema.js";
import type { QuestionSetKind, QuestionType } from "./question.schema.js";

type SetRow = {
  id: string;
  meeting_id: string;
  kind: QuestionSetKind;
  title: string | null;
  time_limit_sec: number | null;
};

type QuestionRow = {
  id: number;
  order_no: number;
  type: QuestionType;
  label: string | null;
  prompt: unknown;
  options: unknown;
  answer: unknown;
  explanation: string | null;
  hint: string | null;
  kana_char: string | null;
  kanji_char: string | null;
};

// Soal baru: isi dari admin, ditambah referensi huruf untuk soal hasil generate.
type NewQuestion = Omit<QuestionInput, "id"> & {
  kanaChar?: string | null;
  kanjiChar?: string | null;
};

// Kode set: ex_<meeting>_c = latihan setelah materi kanji, ex_<meeting>_as = setelah story.
export const kanjiSetId = (meetingId: string) => `ex_${meetingId}_c`;
export const storySetId = (meetingId: string) => `ex_${meetingId}_as`;

const READING_SEPARATOR = "、";

// Kun'yomi KANJIDIC2 "た.べる" → "た(べる)": bagian dalam kurung adalah okurigana.
// Tanda "-" (dipakai sebagai akhiran/awalan) dibuang.
function formatKun(reading: string): string {
  const clean = reading.replace(/-/g, "");
  const [stem, okurigana] = clean.split(".");
  return okurigana ? `${stem}(${okurigana})` : (stem ?? clean);
}

const firstReading = (readings: string | null) =>
  readings
    ?.split(READING_SEPARATOR)
    .map((r) => r.trim())
    .find((r) => r.length > 0) ?? null;

// Validasi bentuk soal pilihan ganda. Opsi boleh hanya berisi jawaban benar
// (pengecoh belum diisi) selama meeting masih draft.
function checkChoice(q: NewQuestion, no: number): string | null {
  if (q.type !== "choice") return null;
  const { options, answer } = q;
  if (
    !Array.isArray(options) ||
    options.some((o) => typeof o !== "string" || o.length === 0)
  ) {
    return `Soal ${no}: options harus berupa daftar teks`;
  }
  const index = (answer as { index?: unknown } | null)?.index;
  if (
    typeof index !== "number" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= options.length
  ) {
    return `Soal ${no}: answer.index harus menunjuk salah satu options`;
  }
  if (new Set(options).size !== options.length)
    return `Soal ${no}: ada opsi yang kembar`;
  return null;
}

function toQuestion(r: QuestionRow): AdminQuestion {
  return {
    id: r.id,
    orderNo: r.order_no,
    type: r.type,
    label: r.label,
    prompt: r.prompt,
    options: r.options,
    answer: r.answer,
    explanation: r.explanation,
    hint: r.hint,
    kanaChar: r.kana_char,
    kanjiChar: r.kanji_char,
  };
}

async function insertQuestion(
  client: PoolClient,
  setId: string,
  orderNo: number,
  q: NewQuestion,
) {
  await client.query(
    `INSERT INTO questions (set_id, order_no, type, label, prompt, options, answer, explanation, hint, kana_char, kanji_char)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8, $9, $10, $11)`,
    [
      setId,
      orderNo,
      q.type,
      q.label ?? null,
      JSON.stringify(q.prompt ?? null),
      JSON.stringify(q.options ?? null),
      JSON.stringify(q.answer),
      q.explanation ?? null,
      q.hint ?? null,
      q.kanaChar ?? null,
      q.kanjiChar ?? null,
    ],
  );
}

export function createQuestionAdminService(app: FastifyInstance) {
  async function getSet(setId: string): Promise<AdminQuestionSet> {
    const { rows: sets } = await app.pg.query<SetRow>(
      "SELECT id, meeting_id, kind, title, time_limit_sec FROM question_sets WHERE id = $1",
      [setId],
    );
    const set = sets[0];
    if (!set)
      throw app.httpErrors.notFound(`Question set ${setId} tidak ditemukan`);
    const { rows } = await app.pg.query<QuestionRow>(
      `SELECT id, order_no, type, label, prompt, options, answer, explanation, hint, kana_char, kanji_char
       FROM questions WHERE set_id = $1 ORDER BY order_no`,
      [setId],
    );
    return {
      id: set.id,
      meetingId: set.meeting_id,
      kind: set.kind,
      title: set.title,
      timeLimitSec: set.time_limit_sec,
      questions: rows.map(toQuestion),
    };
  }

  async function findMeeting(meetingId: string) {
    const { rows } = await app.pg.query<{ learn_type: string | null }>(
      "SELECT learn_type FROM meetings WHERE id = $1",
      [meetingId],
    );
    if (!rows[0])
      throw app.httpErrors.notFound(`Meeting ${meetingId} tidak ditemukan`);
    return rows[0];
  }

  async function ensureSetFree(setId: string) {
    const { rows } = await app.pg.query(
      "SELECT 1 FROM question_sets WHERE id = $1",
      [setId],
    );
    if (rows.length > 0) {
      throw app.httpErrors.conflict(
        `Question set ${setId} sudah ada, ubah lewat PUT /${setId}/questions`,
      );
    }
  }

  /**
   * Di DALAM transaksi: buat ex_<meeting>_c dari meeting_kanji. Lewat `client` supaya
   * bisa dipanggil di transaksi create meeting (meeting_kanji-nya belum di-commit).
   */
  async function insertKanjiSet(
    client: PoolClient,
    meetingId: string,
  ): Promise<string> {
    const setId = kanjiSetId(meetingId);
    const { rows: kanji } = await client.query<{
      char: string;
      meaning: string | null;
      reading_on_yomi: string | null;
      reading_kun_yomi: string | null;
    }>(
      `SELECT k.char, k.meaning, k.reading_on_yomi, k.reading_kun_yomi
       FROM meeting_kanji mk JOIN kanji k ON k.char = mk.kanji_char
       WHERE mk.meeting_id = $1
       ORDER BY mk.order_no`,
      [meetingId],
    );
    if (kanji.length === 0) {
      throw app.httpErrors.badRequest(`Meeting ${meetingId} belum punya kanji`);
    }

    const questions: NewQuestion[] = kanji.flatMap((k) => {
      const on = firstReading(k.reading_on_yomi);
      const kunRaw = firstReading(k.reading_kun_yomi);
      const kun = kunRaw ? formatKun(kunRaw) : null;
      const make = (label: string, reading: string): NewQuestion => ({
        type: "choice",
        label,
        prompt: { text: k.char },
        options: [reading],
        answer: { index: 0 },
        // hint = arti kanji (ikut diperbarui saat admin mengubah arti kanji, lihat
        // syncKanjiHints di admin-kanji.service). explanation dibiarkan kosong.
        hint: k.meaning,
        kanjiChar: k.char,
      });
      return [
        ...(on ? [make("Pilih on'yomi kanji ini", on)] : []),
        ...(kun ? [make("Pilih kun'yomi kanji ini", kun)] : []),
      ];
    });

    await client.query(
      "INSERT INTO question_sets (id, meeting_id, kind, title) VALUES ($1, $2, 'latihan', 'Latihan kanji')",
      [setId, meetingId],
    );
    for (const [i, q] of questions.entries())
      await insertQuestion(client, setId, i + 1, q);
    return setId;
  }

  return {
    getSet,

    /**
     * Latihan setelah materi kanji (ex_<meeting>_c): satu soal on'yomi dan satu soal
     * kun'yomi per kanji meeting itu. Opsi baru berisi jawaban benar; pengecoh diisi
     * admin lewat PUT.
     */
    async generateKanji(meetingId: string): Promise<AdminQuestionSet> {
      const meeting = await findMeeting(meetingId);
      if (meeting.learn_type !== "kanji") {
        throw app.httpErrors.badRequest(
          `Meeting ${meetingId} bukan meeting kanji`,
        );
      }
      const setId = kanjiSetId(meetingId);
      await ensureSetFree(setId);
      await app.pg.transact((client) => insertKanjiSet(client, meetingId));
      return getSet(setId);
    },

    insertKanjiSet,

    /** Latihan setelah story (ex_<meeting>_as): set kosong, soalnya diisi admin. */
    async generateStory(meetingId: string): Promise<AdminQuestionSet> {
      await findMeeting(meetingId);
      const setId = storySetId(meetingId);
      await ensureSetFree(setId);
      await app.pg.query(
        "INSERT INTO question_sets (id, meeting_id, kind, title) VALUES ($1, $2, 'latihan', 'Latihan cerita')",
        [setId, meetingId],
      );
      return getSet(setId);
    },

    /**
     * Menyimpan isi form: soal dengan id diubah, tanpa id ditambahkan, dan soal set ini
     * yang tidak dikirim dihapus. order_no mengikuti urutan array.
     */
    async replaceQuestions(
      setId: string,
      input: QuestionInput[],
    ): Promise<AdminQuestionSet> {
      const { rows: sets } = await app.pg.query<{ status: string }>(
        `SELECT m.status FROM question_sets qs JOIN meetings m ON m.id = qs.meeting_id
         WHERE qs.id = $1`,
        [setId],
      );
      const set = sets[0];
      if (!set)
        throw app.httpErrors.notFound(`Question set ${setId} tidak ditemukan`);

      for (const [i, q] of input.entries()) {
        const problem = checkChoice(q, i + 1);
        if (problem) throw app.httpErrors.badRequest(problem);
      }

      const { rows: current } = await app.pg.query<{ id: number }>(
        "SELECT id FROM questions WHERE set_id = $1",
        [setId],
      );
      const currentIds = new Set(current.map((r) => r.id));
      const sentIds = input.flatMap((q) => (q.id ? [q.id] : []));
      if (new Set(sentIds).size !== sentIds.length) {
        throw app.httpErrors.badRequest("Ada id soal yang dikirim dua kali");
      }
      const foreign = sentIds.filter((id) => !currentIds.has(id));
      if (foreign.length > 0) {
        throw app.httpErrors.badRequest(
          `Soal ${foreign.join(", ")} bukan milik set ${setId}`,
        );
      }
      const toDelete = [...currentIds].filter((id) => !sentIds.includes(id));
      // Setelah publish, soal bisa sudah dijawab user (attempt_answers), jadi jangan dihapus.
      if (toDelete.length > 0 && set.status !== "draft") {
        throw app.httpErrors.conflict(
          "Soal tidak bisa dihapus setelah meeting dipublish",
        );
      }

      await app.pg.transact(async (client) => {
        if (toDelete.length > 0) {
          await client.query(
            "DELETE FROM questions WHERE id = ANY($1::int[])",
            [toDelete],
          );
        }
        // Pindahkan dulu ke nomor negatif supaya UNIQUE (set_id, order_no) tidak bentrok
        // saat urutan ditukar.
        await client.query(
          "UPDATE questions SET order_no = -order_no WHERE set_id = $1",
          [setId],
        );
        for (const [i, q] of input.entries()) {
          if (q.id) {
            await client.query(
              `UPDATE questions SET order_no = $2, type = $3, label = $4, prompt = $5::jsonb,
                 options = $6::jsonb, answer = $7::jsonb,
                 explanation = CASE WHEN $8 THEN $9 ELSE explanation END,
                 hint = CASE WHEN $10 THEN $11 ELSE hint END
               WHERE id = $1`,
              [
                q.id,
                i + 1,
                q.type,
                q.label ?? null,
                JSON.stringify(q.prompt ?? null),
                JSON.stringify(q.options ?? null),
                JSON.stringify(q.answer),
                q.explanation !== undefined, // tidak dikirim → yang lama dipertahankan
                q.explanation ?? null,
                q.hint !== undefined,
                q.hint ?? null,
              ],
            );
          } else {
            await insertQuestion(client, setId, i + 1, q);
          }
        }
      });
      return getSet(setId);
    },
  };
}

export type QuestionAdminService = ReturnType<
  typeof createQuestionAdminService
>;
