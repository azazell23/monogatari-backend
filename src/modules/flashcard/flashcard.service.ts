import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { createFlashcard as createInitialSchedule } from "../../utils/fsrs.js";
import type {
  Flashcard,
  FlashcardKind,
  FlashcardState,
  NewFlashcard,
} from "./flashcard.schema.js";

type FlashcardRow = {
  id: string;
  word_id: number | null;
  kana_char: string | null;
  kanji_char: string | null;
  question_id: number | null;
  added_at: Date;
  due: Date;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: FlashcardState;
  last_review: Date | null;
  updated_at: Date;
};

type CardContent =
  | {
      kind: "word";
      wordId: number;
      kanaChar: null;
      kanjiChar: null;
      questionId: null;
    }
  | {
      kind: "kana";
      wordId: null;
      kanaChar: string;
      kanjiChar: null;
      questionId: null;
    }
  | {
      kind: "kanji";
      wordId: null;
      kanaChar: null;
      kanjiChar: string;
      questionId: null;
    }
  | {
      kind: "question";
      wordId: null;
      kanaChar: null;
      kanjiChar: null;
      questionId: number;
    };

const RETURNING_CARD = `
  id, word_id, kana_char, kanji_char, question_id, added_at, due,
  stability, difficulty, elapsed_days, scheduled_days, learning_steps,
  reps, lapses, state, last_review, updated_at
`;

const PUBLISHED_WORD_CONTENT = `
  EXISTS (
    SELECT 1
    FROM line_tokens lt
    JOIN story_lines sl ON sl.id = lt.line_id
    JOIN scenes sc ON sc.id = sl.scene_id
    JOIN stories s ON s.id = sc.story_id
    JOIN meetings m ON m.id = s.meeting_id
    WHERE lt.word_id = w.id
      AND m.status = 'published'
  )
  OR EXISTS (
    SELECT 1
    FROM kana_words kw
    JOIN kana k ON k.char = kw.char
    JOIN meetings m ON m.kana_group_key = k.group_key
    WHERE kw.word_id = w.id
      AND m.learn_type = 'kana'
      AND m.status = 'published'
  )
  OR EXISTS (
    SELECT 1
    FROM kanji_words kw
    JOIN meeting_kanji mk ON mk.kanji_char = kw.char
    JOIN meetings m ON m.id = mk.meeting_id
    WHERE kw.word_id = w.id
      AND m.status = 'published'
  )
`;

const PUBLISHED_CARD_CONTENT = `
  (
    (
      c.word_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM words w WHERE w.id = c.word_id AND (${PUBLISHED_WORD_CONTENT}))
    )
    OR (
      c.kana_char IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM kana k
        JOIN meetings m ON m.kana_group_key = k.group_key
        WHERE k.char = c.kana_char
          AND m.learn_type = 'kana'
          AND m.status = 'published'
      )
    )
    OR (
      c.kanji_char IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM meeting_kanji mk
        JOIN meetings m ON m.id = mk.meeting_id
        WHERE mk.kanji_char = c.kanji_char
          AND m.status = 'published'
      )
    )
    OR (
      c.question_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM questions q
        JOIN question_sets qs ON qs.id = q.set_id
        JOIN meetings m ON m.id = qs.meeting_id
        WHERE q.id = c.question_id
          AND m.status = 'published'
      )
    )
  )
`;

function getCardContent(
  input: NewFlashcard,
  app: FastifyInstance,
): CardContent {
  const references = [
    input.wordId !== undefined,
    input.kanaChar !== undefined,
    input.kanjiChar !== undefined,
    input.questionId !== undefined,
  ];
  if (references.filter(Boolean).length !== 1) {
    throw app.httpErrors.badRequest(
      "Exactly one of wordId, kanaChar, kanjiChar, or questionId is required",
    );
  }

  if (input.wordId !== undefined) {
    return {
      kind: "word",
      wordId: input.wordId,
      kanaChar: null,
      kanjiChar: null,
      questionId: null,
    };
  }
  if (input.kanaChar !== undefined) {
    return {
      kind: "kana",
      wordId: null,
      kanaChar: input.kanaChar,
      kanjiChar: null,
      questionId: null,
    };
  }
  if (input.kanjiChar !== undefined) {
    return {
      kind: "kanji",
      wordId: null,
      kanaChar: null,
      kanjiChar: input.kanjiChar,
      questionId: null,
    };
  }
  if (input.questionId !== undefined) {
    return {
      kind: "question",
      wordId: null,
      kanaChar: null,
      kanjiChar: null,
      questionId: input.questionId,
    };
  }

  throw app.httpErrors.badRequest(
    "Exactly one flashcard content reference is required",
  );
}

function toFlashcard(row: FlashcardRow, app: FastifyInstance): Flashcard {
  const references = [
    row.word_id,
    row.kana_char,
    row.kanji_char,
    row.question_id,
  ];
  if (references.filter((reference) => reference !== null).length !== 1) {
    throw app.httpErrors.internalServerError(
      `Flashcard "${row.id}" must reference exactly one content item`,
    );
  }

  const fields = {
    id: row.id,
    addedAt: row.added_at.toISOString(),
    due: row.due.toISOString(),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsed_days,
    scheduledDays: row.scheduled_days,
    learningSteps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    lastReview: row.last_review?.toISOString() ?? null,
    updatedAt: row.updated_at.toISOString(),
  };

  if (row.word_id !== null) {
    return {
      ...fields,
      kind: "word",
      wordId: row.word_id,
      kanaChar: null,
      kanjiChar: null,
      questionId: null,
    };
  }
  if (row.kana_char !== null) {
    return {
      ...fields,
      kind: "kana",
      wordId: null,
      kanaChar: row.kana_char,
      kanjiChar: null,
      questionId: null,
    };
  }
  if (row.kanji_char !== null) {
    return {
      ...fields,
      kind: "kanji",
      wordId: null,
      kanaChar: null,
      kanjiChar: row.kanji_char,
      questionId: null,
    };
  }

  if (row.question_id === null) {
    throw app.httpErrors.internalServerError(
      `Flashcard "${row.id}" has no content reference`,
    );
  }
  return {
    ...fields,
    kind: "question",
    wordId: null,
    kanaChar: null,
    kanjiChar: null,
    questionId: row.question_id,
  };
}

export function createFlashcardService(app: FastifyInstance) {
  async function hasPublishedContent(
    client: PoolClient,
    content: CardContent,
  ): Promise<boolean> {
    let query: string;
    let value: number | string;

    switch (content.kind) {
      case "word":
        query = `SELECT EXISTS (
          SELECT 1 FROM words w
          WHERE w.id = $1 AND (${PUBLISHED_WORD_CONTENT})
        ) AS is_available`;
        value = content.wordId;
        break;
      case "kana":
        query = `SELECT EXISTS (
          SELECT 1
          FROM kana k
          JOIN meetings m ON m.kana_group_key = k.group_key
          WHERE k.char = $1
            AND m.learn_type = 'kana'
            AND m.status = 'published'
        ) AS is_available`;
        value = content.kanaChar;
        break;
      case "kanji":
        query = `SELECT EXISTS (
          SELECT 1
          FROM meeting_kanji mk
          JOIN meetings m ON m.id = mk.meeting_id
          WHERE mk.kanji_char = $1 AND m.status = 'published'
        ) AS is_available`;
        value = content.kanjiChar;
        break;
      case "question":
        query = `SELECT EXISTS (
          SELECT 1
          FROM questions q
          JOIN question_sets qs ON qs.id = q.set_id
          JOIN meetings m ON m.id = qs.meeting_id
          WHERE q.id = $1 AND m.status = 'published'
        ) AS is_available`;
        value = content.questionId;
        break;
    }

    const { rows } = await client.query<{ is_available: boolean }>(query, [
      value,
    ]);
    return rows[0]?.is_available === true;
  }

  return {
    async create(userId: string, input: NewFlashcard): Promise<Flashcard> {
      const content = getCardContent(input, app);
      const now = new Date();
      const schedule = createInitialSchedule(now);

      try {
        return await app.pg.transact(async (client) => {
          if (!(await hasPublishedContent(client, content))) {
            throw app.httpErrors.notFound(
              "Flashcard content was not found in a published meeting",
            );
          }

          const { rows } = await client.query<FlashcardRow>(
            `INSERT INTO cards (
               user_id, word_id, kana_char, kanji_char, question_id, added_at,
               due, stability, difficulty, elapsed_days, scheduled_days,
               learning_steps, reps, lapses, state, last_review, updated_at
             )
             VALUES (
               $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
               $11, $12, $13, $14, $15, $16, $17
             )
             ON CONFLICT DO NOTHING
             RETURNING ${RETURNING_CARD}`,
            [
              userId,
              content.wordId,
              content.kanaChar,
              content.kanjiChar,
              content.questionId,
              now,
              new Date(schedule.due),
              schedule.stability,
              schedule.difficulty,
              schedule.elapsedDays,
              schedule.scheduledDays,
              schedule.learningSteps,
              schedule.reps,
              schedule.lapses,
              schedule.state,
              schedule.lastReview ? new Date(schedule.lastReview) : null,
              now,
            ],
          );
          const row = rows[0];
          if (!row) {
            throw app.httpErrors.conflict(
              "Flashcard for this content already exists",
            );
          }
          return toFlashcard(row, app);
        });
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23503"
        ) {
          throw app.httpErrors.notFound(
            "Flashcard content or user was not found",
          );
        }
        throw error;
      }
    },

    /**
     * Dipanggil meeting service saat SEMUA step meeting selesai, di dalam transaksi
     * yang sama dengan update progress. Membuat kartu untuk:
     *   - semua kata yang ditautkan token story meeting itu (kecuali partikel/kata bantu)
     *   - kanji yang diajarkan (meeting kanji) atau kana grup-nya (meeting kana)
     * Kartu yang sudah ada tidak diubah (ON CONFLICT DO NOTHING), jadi jadwal FSRS
     * tidak ter-reset dan aman dipanggil berulang. Mengembalikan jumlah kartu baru.
     */
    async addMeetingCards(
      client: PoolClient,
      userId: string,
      meetingId: string,
    ): Promise<number> {
      const now = new Date();
      const s = createInitialSchedule(now);
      const { rowCount } = await client.query(
        `INSERT INTO cards (
           user_id, word_id, kana_char, kanji_char, added_at,
           due, stability, difficulty, elapsed_days, scheduled_days,
           learning_steps, reps, lapses, state, last_review, updated_at
         )
         SELECT $1, src.word_id, src.kana_char, src.kanji_char, $3,
                $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $3
         FROM (
           SELECT DISTINCT lt.word_id, NULL::text AS kana_char, NULL::text AS kanji_char
           FROM stories st
           JOIN scenes sc ON sc.story_id = st.id
           JOIN story_lines sl ON sl.scene_id = sc.id
           JOIN line_tokens lt ON lt.line_id = sl.id
           JOIN words w ON w.id = lt.word_id
           WHERE st.meeting_id = $2
             AND NOT (string_to_array(COALESCE(w.pos, ''), ',')
                      && ARRAY['prt', 'aux', 'aux-v', 'aux-adj', 'cop'])
           UNION ALL
           SELECT NULL, NULL, mk.kanji_char
           FROM meeting_kanji mk
           WHERE mk.meeting_id = $2
           UNION ALL
           SELECT NULL, k.char, NULL
           FROM meetings m
           JOIN kana k ON k.group_key = m.kana_group_key
           WHERE m.id = $2 AND m.learn_type = 'kana'
         ) src
         ON CONFLICT DO NOTHING`,
        [
          userId,
          meetingId,
          now,
          new Date(s.due),
          s.stability,
          s.difficulty,
          s.elapsedDays,
          s.scheduledDays,
          s.learningSteps,
          s.reps,
          s.lapses,
          s.state,
          s.lastReview ? new Date(s.lastReview) : null,
        ],
      );
      return rowCount ?? 0;
    },

    async getDue(userId: string): Promise<Flashcard[]> {
      const { rows } = await app.pg.query<FlashcardRow>(
        `SELECT ${RETURNING_CARD}
         FROM cards c
         WHERE c.user_id = $1
           AND c.due <= now()
           AND ${PUBLISHED_CARD_CONTENT}
         ORDER BY c.due, c.id`,
        [userId],
      );

      return rows.map((row) => toFlashcard(row, app));
    },

    async delete(userId: string, id: string): Promise<void> {
      const { rowCount } = await app.pg.query(
        "DELETE FROM cards WHERE user_id = $1 AND id = $2",
        [userId, id],
      );
      if (rowCount === 0) {
        throw app.httpErrors.notFound(`Flashcard "${id}" not found`);
      }
    },
  };
}

export type FlashcardService = ReturnType<typeof createFlashcardService>;
