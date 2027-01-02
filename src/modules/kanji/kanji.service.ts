import type { FastifyInstance } from "fastify";
import type {
  Kanji,
  KanjiExample,
  KanjiList,
  KanjiPart,
} from "./kanji.schema.js";

type KanjiRow = {
  char: string;
  meaning: string | null;
  story: string | null;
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
  reading: string | null;
  romaji: string;
  meaning: string | null;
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
        k.char,
        k.meaning,
        k.story,
        (
          SELECT p.level
          FROM meeting_kanji mk
          JOIN meetings m ON m.id = mk.meeting_id
          JOIN phases p ON p.id = m.phase_id
          WHERE mk.kanji_char = k.char
            AND m.status = 'published'
          ORDER BY m.order_no
          LIMIT 1
        ) AS level
      FROM kanji k
      WHERE k.char = ANY($1)
        AND EXISTS (
          SELECT 1
          FROM meeting_kanji mk
          JOIN meetings m ON m.id = mk.meeting_id
          WHERE mk.kanji_char = k.char
            AND m.status = 'published'
        );
      `,
      [uniqueChars],
    );
    const kanjiByChar = new Map<string, Kanji>();
    for (const row of kanjiRows) {
      kanjiByChar.set(row.char, {
        char: row.char,
        meaning: row.meaning,
        story: row.story,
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
          kw.char AS kanji_char,
          w.text AS word,
          w.furigana AS reading,
          w.romaji,
          w.meaning
        FROM kanji_words kw
        JOIN words w ON w.id = kw.word_id
        WHERE kw.char = ANY($1)
        ORDER BY kw.char, w.id;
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
    /** Kanji yang diajarkan di meeting published, urut sesuai meeting. */
    async listKanji(): Promise<KanjiList> {
      const { rows } = await app.pg.query<{
        char: string;
        meaning: string | null;
        reading_on_yomi: string | null;
        reading_kun_yomi: string | null;
        meeting_id: string;
      }>(
        `SELECT k.char, k.meaning, k.reading_on_yomi, k.reading_kun_yomi, mk.meeting_id
         FROM meeting_kanji mk
         JOIN meetings m ON m.id = mk.meeting_id AND m.status = 'published'
         JOIN kanji k ON k.char = mk.kanji_char
         ORDER BY m.order_no, mk.order_no`,
      );
      return rows.map((r) => ({
        char: r.char,
        meaning: r.meaning,
        onyomi: r.reading_on_yomi,
        kunyomi: r.reading_kun_yomi,
        meetingId: r.meeting_id,
      }));
    },
    getByChars,
  };
}

export type KanjiService = ReturnType<typeof createKanjiService>;
