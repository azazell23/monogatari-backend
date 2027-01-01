import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { applyExamCutoff, getExamCutoffDate } from "../../utils/exam-cutoff.js";
import {
  createFlashcard as createInitialSchedule,
  reviewFlashcard,
  type FlashcardRating,
} from "../../utils/fsrs.js";
import type { QuestionType } from "../question/question.schema.js";
import type {
  Flashcard,
  FlashcardRatingValue,
  FlashcardReviewResult,
  FlashcardState,
  ReviewFlashcard,
} from "./flashcard.schema.js";

// ---- Aturan rating (diatur di sini) -------------------------------------------
/** Jawaban benar di bawah ini (tanpa hint) = Easy. */
export const EASY_MAX_MS = 5_000;
/** Jawaban benar di atas ini = Hard. */
export const SLOW_MIN_MS = 10_000;
/** Di atas ini dianggap HP ditinggal: waktu diabaikan, jawaban benar = Good. */
export const IDLE_MIN_MS = 10 * 60_000;

// ---- Aturan kartu baru ---------------------------------------------------------
/** Kartu baru baru bisa dikerjakan 24 jam setelah dibuat (selesai meeting). */
export const NEW_CARD_DELAY_MS = 24 * 60 * 60_000;
/** Kartu dari soal simulasi yang salah: maksimal sekian kartu jatuh tempo per hari. */
export const SIMULATION_CARDS_PER_DAY = 10;

const RATING_NAME: Record<FlashcardRatingValue, FlashcardRating> = {
  1: "again",
  2: "hard",
  3: "good",
  4: "easy",
};

/**
 * Salah → 1 Again
 * Benar + hint, atau benar tapi lambat (> 10 dtk) → 2 Hard
 * Benar cepat (< 5 dtk) tanpa hint → 4 Easy
 * Benar lainnya → 3 Good
 */
export function ratingFromAnswer(input: {
  correct: boolean;
  helpUsed: boolean;
  durationMs: number;
}): FlashcardRatingValue {
  if (!input.correct) return 1;
  if (input.helpUsed) return 2;
  if (input.durationMs >= IDLE_MIN_MS) return 3;
  if (input.durationMs > SLOW_MIN_MS) return 2;
  if (input.durationMs < EASY_MAX_MS) return 4;
  return 3;
}

/** Waktu review dari client, dijaga agar tidak di masa depan dan tidak sebelum review terakhir. */
function clampReviewedAt(
  sent: string | undefined,
  floor: Date,
  now: Date,
): Date {
  const t = sent ? new Date(sent) : now;
  if (t.getTime() > now.getTime()) return now;
  if (t.getTime() < floor.getTime()) return floor;
  return t;
}

// Satu baris = kartu + soal yang diulang (JOIN cards → questions → question_sets).
type FlashcardRow = {
  id: string;
  question_id: number;
  set_id: string;
  meeting_id: string | null;
  stimulus: unknown;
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
  q_type: QuestionType;
  q_label: string | null;
  q_prompt: unknown;
  q_options: unknown;
  q_answer: unknown;
  q_explanation: string | null;
  q_hint: string | null;
  q_kana_char: string | null;
  q_kanji_char: string | null;
};

// Soal latihan tampil kalau meeting-nya published; soal simulasi kalau set-nya published.
const PUBLISHED = `(m.status = 'published' OR qs.status = 'published')`;

// Kartu dari soal simulasi bisa berasal dari soal grup (satu bacaan/audio untuk beberapa soal).
// stimulus = prompt soal pertama grup itu, supaya kartu anggota grup tetap punya bacaan/audionya.
const CARD_SELECT = `
  SELECT
    c.id, c.question_id, q.set_id, qs.meeting_id, gl.prompt AS stimulus, c.added_at, c.due,
    c.stability, c.difficulty, c.elapsed_days, c.scheduled_days, c.learning_steps,
    c.reps, c.lapses, c.state, c.last_review, c.updated_at,
    q.type AS q_type, q.label AS q_label, q.prompt AS q_prompt, q.options AS q_options,
    q.answer AS q_answer, q.explanation AS q_explanation, q.hint AS q_hint,
    q.kana_char AS q_kana_char, q.kanji_char AS q_kanji_char
  FROM cards c
  JOIN questions q ON q.id = c.question_id
  JOIN question_sets qs ON qs.id = q.set_id
  LEFT JOIN meetings m ON m.id = qs.meeting_id
  LEFT JOIN LATERAL (
    SELECT g.prompt FROM questions g
    WHERE q.group_no IS NOT NULL AND g.set_id = q.set_id
      AND g.group_no = q.group_no AND g.order_no < q.order_no
    ORDER BY g.order_no LIMIT 1
  ) gl ON true
`;

function toFlashcard(row: FlashcardRow): Flashcard {
  return {
    id: row.id,
    questionId: row.question_id,
    setId: row.set_id,
    meetingId: row.meeting_id,
    stimulus: row.stimulus ?? null,
    question: {
      id: row.question_id,
      type: row.q_type,
      label: row.q_label,
      prompt: row.q_prompt,
      options: row.q_options,
      answer: row.q_answer,
      explanation: row.q_explanation,
      hint: row.q_hint,
      kanaChar: row.q_kana_char,
      kanjiChar: row.q_kanji_char,
    },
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
}

// Nilai awal FSRS untuk kartu baru, urutannya sama dengan kolom di INSERT di bawah.
// due digeser 24 jam supaya kartu tidak bisa dikerjakan di hari yang sama dengan meeting-nya,
// lalu dipotong ke H-1 ujian kalau berlaku (lihat applyExamCutoff).
function initialSchedule(now: Date, examDate: string | null = null) {
  const s = createInitialSchedule(now);
  return [
    applyExamCutoff(new Date(now.getTime() + NEW_CARD_DELAY_MS), now, examDate),
    s.stability,
    s.difficulty,
    s.elapsedDays,
    s.scheduledDays,
    s.learningSteps,
    s.reps,
    s.lapses,
    s.state,
    s.lastReview ? new Date(s.lastReview) : null,
  ];
}

const INSERT_COLUMNS = `
  user_id, question_id, added_at, due, stability, difficulty, elapsed_days,
  scheduled_days, learning_steps, reps, lapses, state, last_review, updated_at
`;

export function createFlashcardService(app: FastifyInstance) {
  /** Kartu yang bisa dikerjakan sekarang (sama persis dengan isi /due). */
  async function countPending(userId: string): Promise<number> {
    const { rows } = await app.pg.query<{ n: number }>(
      `SELECT count(*)::int AS n
       FROM cards c
       JOIN questions q ON q.id = c.question_id
       JOIN question_sets qs ON qs.id = q.set_id
       LEFT JOIN meetings m ON m.id = qs.meeting_id
       WHERE c.user_id = $1 AND c.due <= now() AND ${PUBLISHED}`,
      [userId],
    );
    return rows[0]?.n ?? 0;
  }

  /** Beban hari ini: jumlah kartu BERBEDA yang direview sejak 00:00 waktu server DB. */
  async function countReviewedToday(userId: string): Promise<number> {
    const { rows } = await app.pg.query<{ n: number }>(
      `SELECT count(DISTINCT card_id)::int AS n FROM review_logs
       WHERE user_id = $1 AND reviewed_at >= date_trunc('day', now())`,
      [userId],
    );
    return rows[0]?.n ?? 0;
  }

  async function findOne(userId: string, id: string): Promise<Flashcard> {
    const { rows } = await app.pg.query<FlashcardRow>(
      `${CARD_SELECT} WHERE c.user_id = $1 AND c.id = $2`,
      [userId, id],
    );
    if (!rows[0]) throw app.httpErrors.notFound(`Flashcard "${id}" not found`);
    return toFlashcard(rows[0]);
  }

  return {
    /** Tambah satu kartu dari soal (misalnya soal yang salah dijawab). */
    async create(userId: string, questionId: number): Promise<Flashcard> {
      const { rows: available } = await app.pg.query(
        `SELECT 1
         FROM questions q
         JOIN question_sets qs ON qs.id = q.set_id
         LEFT JOIN meetings m ON m.id = qs.meeting_id
         WHERE q.id = $1 AND ${PUBLISHED}`,
        [questionId],
      );
      if (available.length === 0) {
        throw app.httpErrors.notFound(
          "Soal tidak ditemukan di meeting yang sudah dipublish",
        );
      }

      const now = new Date();
      const examDate = await getExamCutoffDate(app.pg, userId);
      const { rows } = await app.pg.query<{ id: string }>(
        `INSERT INTO cards (${INSERT_COLUMNS})
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $3)
         ON CONFLICT (user_id, question_id) DO NOTHING
         RETURNING id`,
        [userId, questionId, now, ...initialSchedule(now, examDate)],
      );
      if (!rows[0])
        throw app.httpErrors.conflict("Flashcard untuk soal ini sudah ada");
      return findOne(userId, rows[0].id);
    },

    /**
     * Dipanggil meeting service saat SEMUA step meeting selesai, di dalam transaksi yang
     * sama dengan update progress. Membuat satu kartu untuk setiap soal latihan meeting
     * itu (ex_<meeting>_c dan ex_<meeting>_as). Kartu yang sudah ada tidak diubah, jadi
     * jadwal FSRS tidak ter-reset dan aman dipanggil berulang. Mengembalikan jumlah kartu baru.
     */
    async addMeetingCards(
      client: PoolClient,
      userId: string,
      meetingId: string,
    ): Promise<number> {
      const now = new Date();
      const examDate = await getExamCutoffDate(client, userId);
      const { rowCount } = await client.query(
        `INSERT INTO cards (${INSERT_COLUMNS})
         SELECT $1, q.id, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $3
         FROM questions q
         JOIN question_sets qs ON qs.id = q.set_id
         WHERE qs.meeting_id = $2 AND qs.kind = 'latihan'
         ORDER BY qs.id, q.order_no
         ON CONFLICT (user_id, question_id) DO NOTHING`,
        [userId, meetingId, now, ...initialSchedule(now, examDate)],
      );
      return rowCount ?? 0;
    },

    /**
     * Kartu dari soal simulasi yang dijawab salah (fitur Premium). Dipanggil di dalam transaksi
     * penyelesaian tes. Kartu disebar: maksimal SIMULATION_CARDS_PER_DAY kartu jatuh tempo per hari,
     * mulai 24 jam lagi, supaya tidak menumpuk. Soal yang sudah punya kartu dilewati.
     * Mengembalikan jumlah kartu baru.
     */
    async addQuestionCards(
      client: PoolClient,
      userId: string,
      questionIds: number[],
    ): Promise<number> {
      if (questionIds.length === 0) return 0;
      const now = new Date();
      const examDate = await getExamCutoffDate(client, userId);
      const [, ...rest] = initialSchedule(now);
      const dues = questionIds.map((_, i) =>
        applyExamCutoff(
          new Date(
            now.getTime() +
              NEW_CARD_DELAY_MS +
              Math.floor(i / SIMULATION_CARDS_PER_DAY) * 24 * 60 * 60_000,
          ),
          now,
          examDate,
        ),
      );
      const { rowCount } = await client.query(
        `INSERT INTO cards (${INSERT_COLUMNS})
         SELECT $1, t.qid, $3, t.due, $5, $6, $7, $8, $9, $10, $11, $12, $13, $3
         FROM unnest($2::int[], $4::timestamptz[]) WITH ORDINALITY AS t(qid, due, ord)
         ORDER BY t.ord
         ON CONFLICT (user_id, question_id) DO NOTHING`,
        [userId, questionIds, now, dues, ...rest],
      );
      return rowCount ?? 0;
    },

    /**
     * Catat satu review. Rating dihitung dari jawaban, lalu FSRS menjadwalkan ulang kartu.
     * Idempoten lewat clientId: kiriman ulang dengan clientId yang sama tidak dihitung lagi,
     * hanya mengembalikan kondisi kartu saat ini dan hasil review yang dulu.
     */
    async review(
      userId: string,
      cardId: string,
      input: ReviewFlashcard,
    ): Promise<FlashcardReviewResult> {
      const client = await app.pg.connect();
      let review: FlashcardReviewResult["review"];
      try {
        await client.query("BEGIN");

        // Kunci kartu: request kembar untuk kartu yang sama menunggu di sini.
        const { rows: cards } = await client.query<FlashcardRow>(
          `SELECT * FROM cards WHERE id = $1 AND user_id = $2 FOR UPDATE`,
          [cardId, userId],
        );
        const card = cards[0];
        if (!card)
          throw app.httpErrors.notFound(`Flashcard "${cardId}" not found`);

        const { rows: previous } = await client.query<{
          user_id: string;
          card_id: string;
          rating: FlashcardRatingValue;
          correct: boolean;
          help_used: boolean;
          duration_ms: number;
          reviewed_at: Date;
        }>(
          `SELECT user_id, card_id, rating, correct, help_used, duration_ms, reviewed_at
           FROM review_logs WHERE client_id = $1`,
          [input.clientId],
        );

        if (previous[0]) {
          // Kiriman ulang. clientId dipakai untuk kartu/user lain = salah pakai di client.
          const p = previous[0];
          if (p.user_id !== userId || p.card_id !== card.id) {
            throw app.httpErrors.conflict(
              "clientId sudah dipakai untuk review lain",
            );
          }
          await client.query("COMMIT");
          review = {
            rating: p.rating,
            correct: p.correct,
            helpUsed: p.help_used,
            durationMs: p.duration_ms,
            reviewedAt: p.reviewed_at.toISOString(),
          };
        } else {
          // Kartu baru dari meeting baru bisa dikerjakan 24 jam setelah dibuat (sama dengan /due).
          if (card.state === 0 && card.due.getTime() > Date.now()) {
            throw app.httpErrors.conflict(
              `Kartu baru bisa dikerjakan mulai ${card.due.toISOString()}`,
            );
          }
          const helpUsed = input.helpUsed ?? false;
          const rating = ratingFromAnswer({
            correct: input.correct,
            helpUsed,
            durationMs: input.durationMs,
          });
          const reviewedAt = clampReviewedAt(
            input.reviewedAt,
            card.last_review ?? card.added_at,
            new Date(),
          );

          const result = reviewFlashcard(
            {
              due: card.due.toISOString(),
              stability: card.stability,
              difficulty: card.difficulty,
              elapsedDays: card.elapsed_days,
              scheduledDays: card.scheduled_days,
              learningSteps: card.learning_steps,
              reps: card.reps,
              lapses: card.lapses,
              state: card.state,
              lastReview: card.last_review?.toISOString() ?? null,
            },
            RATING_NAME[rating],
            reviewedAt,
          );
          const next = result.card;
          // Premium + ada tanggal ujian: jadwal tidak boleh lewat H-1 ujian.
          const due = applyExamCutoff(
            new Date(next.due),
            reviewedAt,
            await getExamCutoffDate(client, userId),
          );

          await client.query(
            `UPDATE cards SET
               due = $2, stability = $3, difficulty = $4, elapsed_days = $5,
               scheduled_days = $6, learning_steps = $7, reps = $8, lapses = $9,
               state = $10, last_review = $11, updated_at = now()
             WHERE id = $1`,
            [
              card.id,
              due,
              next.stability,
              next.difficulty,
              next.elapsedDays,
              next.scheduledDays,
              next.learningSteps,
              next.reps,
              next.lapses,
              next.state,
              next.lastReview ? new Date(next.lastReview) : reviewedAt,
            ],
          );

          await client.query(
            `INSERT INTO review_logs
               (user_id, card_id, client_id, rating, state_before, elapsed_days,
                scheduled_days, correct, help_used, duration_ms, reviewed_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
              userId,
              card.id,
              input.clientId,
              rating,
              result.log.stateBefore,
              result.log.elapsedDays,
              result.log.scheduledDays,
              input.correct,
              helpUsed,
              input.durationMs,
              reviewedAt,
            ],
          );

          await client.query("COMMIT");
          review = {
            rating,
            correct: input.correct,
            helpUsed,
            durationMs: input.durationMs,
            reviewedAt: reviewedAt.toISOString(),
          };
        }
      } catch (error) {
        await client.query("ROLLBACK");
        // Balapan clientId yang sama untuk dua kartu berbeda → kena UNIQUE.
        if ((error as { code?: string }).code === "23505") {
          throw app.httpErrors.conflict(
            "clientId sudah dipakai untuk review lain",
          );
        }
        throw error;
      } finally {
        client.release();
      }

      return { card: await findOne(userId, cardId), review };
    },

    async getDue(userId: string): Promise<Flashcard[]> {
      const { rows } = await app.pg.query<FlashcardRow>(
        `${CARD_SELECT}
         WHERE c.user_id = $1 AND c.due <= now() AND ${PUBLISHED}
         ORDER BY c.due, c.id`,
        [userId],
      );
      return rows.map(toFlashcard);
    },

    countPending,
    countReviewedToday,

    async delete(userId: string, id: string): Promise<void> {
      const { rowCount } = await app.pg.query(
        "DELETE FROM cards WHERE user_id = $1 AND id = $2",
        [userId, id],
      );
      if (rowCount === 0)
        throw app.httpErrors.notFound(`Flashcard "${id}" not found`);
    },
  };
}

export type FlashcardService = ReturnType<typeof createFlashcardService>;
