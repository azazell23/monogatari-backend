import type { FastifyInstance } from "fastify";
import type { Word, WordCategory, WordParams } from "./word.schema.js";

type WordRow = {
  id: string;
  text: string;
  reading: string | null;
  romaji: string | null;
  category: WordCategory;
  meaning: string;
  usage_note: string | null;
  extra_note: string | null;
  pos: string | null;
  level: string | null;
  jmdict_id: number | null;
};

type WordFormRow = {
  word_id: string;
  form: string;
  form_type: string;
  romaji: string | null;
  note: string | null;
};

export function createWordService(app: FastifyInstance) {
  async function getByIds(wordIds: string[]): Promise<Map<string, Word>> {
    const uniqueIds = [...new Set(wordIds)];
    const wordsById = new Map<string, Word>();
    if (uniqueIds.length === 0) return wordsById;

    const { rows: wordRows } = await app.pg.query<WordRow>(
      `
      SELECT
        id,
        "text",
        reading,
        romaji,
        category,
        meaning,
        usage_note,
        extra_note,
        pos,
        level,
        jmdict_id
      FROM
        words
      WHERE
        id = ANY($1);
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
        word_id = ANY($1)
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
    getByIds,
  };
}

export type WordService = ReturnType<typeof createWordService>;
