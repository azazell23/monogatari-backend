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
  kanji_char: string;
  part: string;
  note: string | null;
};

type KanjiExampleRow = {
  kanji_char: string;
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
  async function getByChars(kanjiChars: string[]): Promise<Kanji[]> {
    const uniqueChars = [...new Set(kanjiChars)];
    if (uniqueChars.length === 0) return [];

    const { rows: kanjiRows } = await app.pg.query<KanjiRow>(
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
        char = ANY($1);
      `,
      [uniqueChars],
    );
    const kanjiByChar = new Map<string, Kanji>();
    for (const row of kanjiRows) {
      kanjiByChar.set(row.char, {
        char: row.char,
        meaning: row.meaning,
        story: row.story,
        exampleSentence: row.example_sentence,
        exampleTranslation: row.example_translation,
        level: row.level,
        parts: [],
        examples: [],
      });
    }

    const missingChar = uniqueChars.find((char) => !kanjiByChar.has(char));
    if (missingChar) {
      throw app.httpErrors.notFound(`Kanji "${missingChar}" not found`);
    }

    const [partsResult, examplesResult] = await Promise.all([
      app.pg.query<KanjiPartRow>(
        `
        SELECT
          kanji_char,
          part,
          note
        FROM
          kanji_parts
        WHERE
          kanji_char = ANY($1)
        ORDER BY
          kanji_char,
          order_no;
        `,
        [uniqueChars],
      ),
      app.pg.query<KanjiExampleRow>(
        `
        SELECT
          kanji_char,
          word,
          reading,
          romaji,
          meaning
        FROM
          kanji_examples
        WHERE
          kanji_char = ANY($1)
        ORDER BY
          kanji_char,
          order_no;
        `,
        [uniqueChars],
      ),
    ]);

    for (const row of partsResult.rows) {
      const kanji = kanjiByChar.get(row.kanji_char);
      if (!kanji) {
        throw app.httpErrors.internalServerError(
          `Kanji part references missing kanji "${row.kanji_char}"`,
        );
      }
      kanji.parts.push(toKanjiPart(row));
    }
    for (const row of examplesResult.rows) {
      const kanji = kanjiByChar.get(row.kanji_char);
      if (!kanji) {
        throw app.httpErrors.internalServerError(
          `Kanji example references missing kanji "${row.kanji_char}"`,
        );
      }
      kanji.examples.push(toKanjiExample(row));
    }

    return uniqueChars.map((char) => {
      const kanji = kanjiByChar.get(char);
      if (!kanji) {
        throw app.httpErrors.internalServerError(
          `Kanji "${char}" was not loaded`,
        );
      }
      return kanji;
    });
  }

  return {
    async getByChar(kanjiChar: string): Promise<Kanji> {
      const kanji = (await getByChars([kanjiChar]))[0];
      if (!kanji) {
        throw app.httpErrors.notFound(`Kanji "${kanjiChar}" not found`);
      }
      return kanji;
    },
    getByChars,
  };
}

export type KanjiService = ReturnType<typeof createKanjiService>;
