import type { FastifyInstance } from "fastify";
import type { Kanji, KanjiExample, KanjiPart } from "./kanji.schema.js";

type KanjiRow = {
  char: string;
  meaning: string;
  story: string | null;
  example_sentence: unknown;
  example_translation: string | null;
  level: string | null;
};

type KanjiPartRow = {
  part: string;
  note: string | null;
};

type KanjiExampleRow = {
  word: string;
  reading: string;
  romaji: string;
  meaning: string;
};

function toKanjiPart(row: KanjiPartRow): KanjiPart {
  return {
    part: row.part,
    note: row.note,
  };
}

function toKanjiExample(row: KanjiExampleRow): KanjiExample {
  return {
    word: row.word,
    reading: row.reading,
    romaji: row.romaji,
    meaning: row.meaning,
  };
}

export function createKanjiService(app: FastifyInstance) {
  return {
    async getByChar(kanjiChar: string): Promise<Kanji> {
      const { rows } = await app.pg.query<KanjiRow>(
        `
        SELECT
          char,
          meaning,
          story,
          example_sentence,
          example_translation,
          level
        FROM
          kanji
        WHERE
          char = $1;
        `,
        [kanjiChar],
      );
      const row = rows[0];
      if (!row) {
        throw app.httpErrors.notFound(`Kanji "${kanjiChar}" not found`);
      }

      const [partsResult, examplesResult] = await Promise.all([
        app.pg.query<KanjiPartRow>(
          `
          SELECT
            part,
            note
          FROM
            kanji_parts
          WHERE
            kanji_char = $1
          ORDER BY
            order_no;
          `,
          [kanjiChar],
        ),
        app.pg.query<KanjiExampleRow>(
          `
          SELECT
            word,
            reading,
            romaji,
            meaning
          FROM
            kanji_examples
          WHERE
            kanji_char = $1
          ORDER BY
            order_no;
          `,
          [kanjiChar],
        ),
      ]);

      return {
        char: row.char,
        meaning: row.meaning,
        story: row.story,
        exampleSentence: row.example_sentence,
        exampleTranslation: row.example_translation,
        level: row.level,
        parts: partsResult.rows.map(toKanjiPart),
        examples: examplesResult.rows.map(toKanjiExample),
      };
    },
  };
}

export type KanjiService = ReturnType<typeof createKanjiService>;
