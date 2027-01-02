import type { FastifyInstance } from "fastify";
import type {
  Word,
  WordCategory,
  WordList,
  WordParams,
} from "./word.schema.js";

type WordRow = {
  id: number;
  text: string;
  reading: string | null;
  romaji: string | null;
  category: WordCategory;
  meaning: string | null;
  usage_note: string | null;
  extra_note: string | null;
  pos: string | null;
  level: string | null;
  jmdict_id: number | null;
};

type WordFormRow = {
  word_id: number;
  form: string;
  form_type: string;
  romaji: string | null;
  note: string | null;
};

export function createWordService(app: FastifyInstance) {
  async function getByIds(wordIds: number[]): Promise<Map<number, Word>> {
    const uniqueIds = [...new Set(wordIds)];
    const wordsById = new Map<number, Word>();
    if (uniqueIds.length === 0) return wordsById;

    const { rows: wordRows } = await app.pg.query<WordRow>(
      `
      SELECT
        words.id,
        "text",
        furigana AS reading,
        romaji,
        category,
        meaning,
        usage_note,
        extra_note,
        pos,
        (
          SELECT p.level
          FROM line_tokens lt
          JOIN story_lines sl ON sl.id = lt.line_id
          JOIN scenes sc ON sc.id = sl.scene_id
          JOIN stories s ON s.id = sc.story_id
          JOIN meetings m ON m.id = s.meeting_id
          JOIN phases p ON p.id = m.phase_id
          WHERE lt.word_id = words.id
            AND m.status = 'published'
          ORDER BY m.order_no
          LIMIT 1
        ) AS level,
        jmdict_id
      FROM words
      WHERE words.id = ANY($1::int[]);
      `,
      [uniqueIds],
    );

    for (const word of wordRows) {
      wordsById.set(word.id, {
        id: word.id,
        text: word.text,
        reading: word.reading,
        romaji: word.romaji,
        category: word.category,
        meaning: word.meaning,
        usageNote: word.usage_note,
        extraNote: word.extra_note,
        pos: word.pos,
        level: word.level,
        jmdictId: word.jmdict_id,
        forms: [],
      });
    }

    if (wordRows.length === 0) return wordsById;

    const { rows: formRows } = await app.pg.query<WordFormRow>(
      `
      SELECT
        word_id,
        form,
        form_type,
        romaji,
        note
      FROM
        word_forms
      WHERE
        word_id = ANY($1::int[])
      ORDER BY
        word_id,
        order_no NULLS LAST,
        form;
      `,
      [wordRows.map((word) => word.id)],
    );

    for (const form of formRows) {
      const word = wordsById.get(form.word_id);
      if (!word) {
        throw app.httpErrors.internalServerError(
          `Word "${form.word_id}" was not found while loading its forms`,
        );
      }
      word.forms.push({
        form: form.form,
        formType: form.form_type,
        romaji: form.romaji,
        note: form.note,
      });
    }

    return wordsById;
  }

  return {
    async getById(input: WordParams): Promise<Word> {
      const word = (await getByIds([input.word_id])).get(input.word_id);
      if (!word) {
        throw app.httpErrors.notFound(`Word "${input.word_id}" not found`);
      }
      return word;
    },
    /** Kosakata (category 'k') yang muncul di cerita meeting published, urut kemunculan pertama. */
    async listWords(): Promise<WordList> {
      const { rows } = await app.pg.query<{
        id: number;
        text: string;
        furigana: string | null;
        romaji: string;
        meaning: string | null;
        meeting_id: string;
      }>(
        `SELECT id, text, furigana, romaji, meaning, meeting_id
         FROM (
           SELECT DISTINCT ON (w.id)
                  w.id, w.text, w.furigana, w.romaji, w.meaning,
                  m.id AS meeting_id, m.order_no AS meeting_order, sc.order_no AS scene_order,
                  sl.order_no AS line_order, lt.order_no AS token_order
           FROM meetings m
           JOIN stories s ON s.meeting_id = m.id
           JOIN scenes sc ON sc.story_id = s.id
           JOIN story_lines sl ON sl.scene_id = sc.id
           JOIN line_tokens lt ON lt.line_id = sl.id
           JOIN words w ON w.id = lt.word_id AND w.category = 'k'
           WHERE m.status = 'published'
           ORDER BY w.id, m.order_no, sc.order_no, sl.order_no, lt.order_no
         ) first_seen
         ORDER BY meeting_order, scene_order, line_order, token_order`,
      );
      return rows.map((r) => ({
        id: r.id,
        text: r.text,
        furigana: r.furigana,
        romaji: r.romaji,
        meaning: r.meaning,
        meetingId: r.meeting_id,
      }));
    },
    getByIds,
  };
}

export type WordService = ReturnType<typeof createWordService>;
