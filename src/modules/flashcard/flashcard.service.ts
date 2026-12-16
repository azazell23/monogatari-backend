import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { createFlashcard as createInitialSchedule } from "../../utils/fsrs.js";
import type {
  Flashcard,
  FlashcardKind,
  FlashcardSource,
  FlashcardState,
  NewFlashcard,
} from "./flashcard.schema.js";

type FlashcardRow = {
  id: string;
  card_key: string;
  kind: FlashcardKind;
  word_id: string | null;
  kana_char: string | null;
  kanji_char: string | null;
  front: string | null;
  back: string | null;
  source: FlashcardSource | null;
  source_meeting_id: string | null;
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
  deleted_at: Date | null;
};

function toFlashcard(
  row: FlashcardRow,
  app: FastifyInstance,
): Flashcard {
  const fields = {
    id: row.id,
    cardKey: row.card_key,
    source: row.source,
    sourceMeetingId: row.source_meeting_id,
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
    deletedAt: row.deleted_at?.toISOString() ?? null,
  };

  switch (row.kind) {
    case "word":
      if (row.word_id === null) {
        throw app.httpErrors.internalServerError(
          `Word flashcard "${row.id}" has no word reference`,
        );
      }
      return {
        ...fields,
        kind: row.kind,
        wordId: row.word_id,
        kanaChar: null,
        kanjiChar: null,
        front: row.front,
        back: row.back,
      };
    case "kana":
      if (row.kana_char === null) {
        throw app.httpErrors.internalServerError(
          `Kana flashcard "${row.id}" has no kana reference`,
        );
      }
      return {
        ...fields,
        kind: row.kind,
        wordId: null,
        kanaChar: row.kana_char,
        kanjiChar: null,
        front: row.front,
        back: row.back,
      };
    case "kanji":
      if (row.kanji_char === null) {
        throw app.httpErrors.internalServerError(
          `Kanji flashcard "${row.id}" has no kanji reference`,
        );
      }
      return {
        ...fields,
        kind: row.kind,
        wordId: null,
        kanaChar: null,
        kanjiChar: row.kanji_char,
        front: row.front,
        back: row.back,
      };
    case "custom":
      if (row.front === null || row.back === null) {
        throw app.httpErrors.internalServerError(
          `Custom flashcard "${row.id}" is missing its content`,
        );
      }
      return {
        ...fields,
        kind: row.kind,
        wordId: null,
        kanaChar: null,
        kanjiChar: null,
        front: row.front,
        back: row.back,
      };
  }
}

function getCardContent(input: NewFlashcard) {
  switch (input.kind) {
    case "word":
      return {
        cardKey: `word:${input.wordId}`,
        wordId: input.wordId,
        kanaChar: null,
        kanjiChar: null,
        front: null,
        back: null,
      };
    case "kana":
      return {
        cardKey: `kana:${input.kanaChar}`,
        wordId: null,
        kanaChar: input.kanaChar,
        kanjiChar: null,
        front: null,
        back: null,
      };
    case "kanji":
      return {
        cardKey: `kanji:${input.kanjiChar}`,
        wordId: null,
        kanaChar: null,
        kanjiChar: input.kanjiChar,
        front: null,
        back: null,
      };
    case "custom":
      return {
        cardKey: `custom:${randomUUID()}`,
        wordId: null,
        kanaChar: null,
        kanjiChar: null,
        front: input.front,
        back: input.back,
      };
  }
}

export function createFlashcardService(app: FastifyInstance) {
  return {
    async create(userId: string, input: NewFlashcard): Promise<Flashcard> {
      const now = new Date();
      const schedule = createInitialSchedule(now);
      const content = getCardContent(input);

      try {
        const { rows } = await app.pg.query<FlashcardRow>(
          `
          INSERT INTO cards (
            user_id,
            card_key,
            kind,
            word_id,
            kana_char,
            kanji_char,
            front,
            back,
            source,
            source_meeting_id,
            added_at,
            due,
            stability,
            difficulty,
            elapsed_days,
            scheduled_days,
            learning_steps,
            reps,
            lapses,
            state,
            last_review,
            updated_at
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
          )
          RETURNING
            id, card_key, kind, word_id, kana_char, kanji_char, front, back,
            source, source_meeting_id, added_at, due, stability, difficulty,
            elapsed_days, scheduled_days, learning_steps, reps, lapses, state,
            last_review, updated_at, deleted_at;
          `,
          [
            userId,
            content.cardKey,
            input.kind,
            content.wordId,
            content.kanaChar,
            content.kanjiChar,
            content.front,
            content.back,
            input.source,
            input.sourceMeetingId,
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
          throw app.httpErrors.internalServerError(
            "Flashcard was not returned after creation",
          );
        }
        return toFlashcard(row, app);
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23505"
        ) {
          throw app.httpErrors.conflict(
            `Flashcard "${content.cardKey}" already exists`,
          );
        }
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23503"
        ) {
          throw app.httpErrors.notFound(
            "Flashcard content or source meeting was not found",
          );
        }
        throw error;
      }
    },

    async getDue(userId: string): Promise<Flashcard[]> {
      const { rows } = await app.pg.query<FlashcardRow>(
        `
        SELECT
          id, card_key, kind, word_id, kana_char, kanji_char, front, back,
          source, source_meeting_id, added_at, due, stability, difficulty,
          elapsed_days, scheduled_days, learning_steps, reps, lapses, state,
          last_review, updated_at, deleted_at
        FROM
          cards
        WHERE
          user_id = $1
          AND due <= now()
          AND deleted_at IS NULL
        ORDER BY
          due,
          id;
        `,
        [userId],
      );

      return rows.map((row) => toFlashcard(row, app));
    },
  };
}

export type FlashcardService = ReturnType<typeof createFlashcardService>;