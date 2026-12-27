import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import type { FlashcardService } from "../flashcard/flashcard.service.js";
import type { QuestionType } from "../question/question.schema.js";
import type {
  AttemptQuestion,
  AttemptResult,
  AttemptSection,
  AttemptState,
  ChoiceAnswer,
  JftLevel,
  SaveAnswerBody,
  SectionStatus,
  SimulationList,
  SimulationListQuery,
  StartBlockReason,
} from "./simulation.schema.js";

// ---- Aturan (diatur di sini) ----------------------------------------------------

/** Toleransi jeda jaringan setelah deadline untuk menyimpan jawaban / mengunci bagian. */
export const DEADLINE_GRACE_MS = 10_000;
/** Waktu tes kalau set simulasi tidak mengisi time_limit_sec. */
export const DEFAULT_TIME_LIMIT_SEC = 3600;
/** Jumlah simulasi per pemuatan daftar. */
export const SIMULATION_LIST_PAGE_SIZE = 10;

/** Perkiraan skor: linear dari persentase benar ke skala JFT-Basic 10-250. */
export const JFT_SCALE = { min: 10, max: 250 } as const;
/** Batas level resmi JFT-Basic. */
export const JFT_LEVELS: readonly {
  min: number;
  level: Exclude<JftLevel, null>;
}[] = [
  { min: 200, level: "A2.2" },
  { min: 175, level: "A2.1" },
  { min: 145, level: "A1" },
];

export function scaledScore(raw: number, total: number): number {
  if (total <= 0) return JFT_SCALE.min;
  return Math.round(
    JFT_SCALE.min + (raw / total) * (JFT_SCALE.max - JFT_SCALE.min),
  );
}

export function levelOf(score: number): JftLevel {
  return JFT_LEVELS.find((l) => score >= l.min)?.level ?? null;
}

// ---- Tipe baris -----------------------------------------------------------------

type Db = Pick<PoolClient, "query">;

type AttemptRow = {
  id: string;
  user_id: string;
  set_id: string;
  started_at: Date;
  deadline: Date;
  finished_at: Date | null;
  raw_score: number | null;
  total: number | null;
  scaled_score: number | null;
  cards_created: number;
};

type SectionRow = {
  section_id: number;
  order_no: number;
  name: string;
  started_at: Date | null;
  locked_at: Date | null;
  correct: number | null;
  total: number;
  answered: number;
};

type QuestionRow = {
  id: number;
  section_id: number;
  order_no: number;
  group_no: number | null;
  type: QuestionType;
  label: string | null;
  prompt: unknown;
  options: unknown;
  answer: unknown;
  explanation: string | null;
  chosen: ChoiceAnswer | null;
  is_correct: boolean | null;
};

export interface SimulationDependencies {
  flashcard: FlashcardService;
}

export function createSimulationService(
  app: FastifyInstance,
  { flashcard }: SimulationDependencies,
) {
  /** Error HTTP dengan `code` yang bisa dibaca frontend. */
  function fail(status: 402 | 404 | 409, code: string, message: string): Error {
    const base =
      status === 402
        ? app.httpErrors.paymentRequired(message)
        : status === 404
          ? app.httpErrors.notFound(message)
          : app.httpErrors.conflict(message);
    return Object.assign(base, { code });
  }

  async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await app.pg.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async function isPremium(db: Db, userId: string): Promise<boolean> {
    const { rows } = await db.query(
      `SELECT 1 FROM subscriptions
       WHERE user_id = $1 AND status = 'active' AND start_at <= now() AND end_at > now()
       LIMIT 1`,
      [userId],
    );
    return rows.length > 0;
  }

  /** Alasan user tidak boleh mulai simulasi sekarang, atau null kalau boleh. */
  async function startBlock(
    db: Db,
    userId: string,
    premium: boolean,
  ): Promise<StartBlockReason | null> {
    const { rows } = await db.query<{ active: boolean; today: boolean }>(
      `SELECT
         bool_or(finished_at IS NULL) AS active,
         bool_or(started_at >= date_trunc('day', now())) AS today
       FROM test_attempts WHERE user_id = $1`,
      [userId],
    );
    if (rows[0]?.active) return "ATTEMPT_IN_PROGRESS";
    if (rows[0]?.today) return "DAILY_LIMIT";
    // Sistem tiket belum ada: user non-Premium belum bisa memulai.
    if (!premium) return "TICKET_REQUIRED";
    return null;
  }

  async function loadAttempt(
    db: Db,
    userId: string,
    attemptId: string,
    forUpdate = false,
  ): Promise<AttemptRow> {
    const { rows } = await db.query<AttemptRow>(
      `SELECT id, user_id, set_id, started_at, deadline, finished_at,
              raw_score, total, scaled_score, cards_created
       FROM test_attempts WHERE id = $1 AND user_id = $2
       ${forUpdate ? "FOR UPDATE" : ""}`,
      [attemptId, userId],
    );
    if (!rows[0])
      throw fail(
        404,
        "ATTEMPT_NOT_FOUND",
        `Attempt "${attemptId}" tidak ditemukan`,
      );
    return rows[0];
  }

  function isExpired(attempt: AttemptRow): boolean {
    return Date.now() > attempt.deadline.getTime() + DEADLINE_GRACE_MS;
  }

  /** Pemeriksaan umum sebelum mengubah tes yang sedang berjalan. */
  function assertRunning(attempt: AttemptRow) {
    if (attempt.finished_at)
      throw fail(409, "ATTEMPT_FINISHED", "Tes sudah selesai");
    if (isExpired(attempt)) {
      throw fail(
        409,
        "DEADLINE_PASSED",
        "Waktu tes sudah habis, selesaikan tes untuk melihat hasil",
      );
    }
  }

  async function loadSections(
    db: Db,
    attempt: AttemptRow,
  ): Promise<SectionRow[]> {
    const { rows } = await db.query<SectionRow>(
      `SELECT sa.section_id, es.order_no, es.name, sa.started_at, sa.locked_at, sa.correct,
              count(aa.id)::int AS total, count(aa.chosen)::int AS answered
       FROM section_attempts sa
       JOIN exam_sections es ON es.id = sa.section_id
       LEFT JOIN questions q ON q.set_id = $2 AND q.section_id = sa.section_id
       LEFT JOIN attempt_answers aa ON aa.attempt_id = sa.attempt_id AND aa.question_id = q.id
       WHERE sa.attempt_id = $1
       GROUP BY sa.section_id, es.order_no, es.name, sa.started_at, sa.locked_at, sa.correct
       ORDER BY es.order_no`,
      [attempt.id, attempt.set_id],
    );
    return rows;
  }

  function sectionStatus(s: SectionRow): SectionStatus {
    if (s.locked_at) return "locked";
    if (s.started_at) return "active";
    return "waiting";
  }

  async function loadQuestions(
    db: Db,
    attemptId: string,
    sectionId?: number,
  ): Promise<QuestionRow[]> {
    const { rows } = await db.query<QuestionRow>(
      `SELECT q.id, q.section_id, q.order_no, q.group_no, q.type, q.label, q.prompt, q.options,
              q.answer, q.explanation, aa.chosen, aa.is_correct
       FROM attempt_answers aa
       JOIN questions q ON q.id = aa.question_id
       WHERE aa.attempt_id = $1 ${sectionId === undefined ? "" : "AND q.section_id = $2"}
       ORDER BY q.order_no`,
      sectionId === undefined ? [attemptId] : [attemptId, sectionId],
    );
    return rows;
  }

  async function buildState(
    db: Db,
    attempt: AttemptRow,
  ): Promise<AttemptState> {
    const sections = await loadSections(db, attempt);
    const active = sections.find((s) => sectionStatus(s) === "active") ?? null;
    const questions = active
      ? await loadQuestions(db, attempt.id, active.section_id)
      : [];
    return {
      attemptId: attempt.id,
      setId: attempt.set_id,
      deadline: attempt.deadline.toISOString(),
      serverNow: new Date().toISOString(),
      activeSectionId: active?.section_id ?? null,
      sections: sections.map(
        (s): AttemptSection => ({
          sectionId: s.section_id,
          orderNo: s.order_no,
          name: s.name,
          status: sectionStatus(s),
          total: s.total,
          answered: s.answered,
        }),
      ),
      questions: questions.map(
        (q): AttemptQuestion => ({
          id: q.id,
          sectionId: q.section_id,
          orderNo: q.order_no,
          groupNo: q.group_no,
          type: q.type,
          label: q.label,
          prompt: q.prompt,
          options: q.options,
          chosen: q.chosen,
        }),
      ),
    };
  }

  /** Isi correct/total per bagian dari jawaban yang tersimpan. */
  async function scoreSections(
    db: Db,
    attempt: AttemptRow,
    sectionId?: number,
  ) {
    await db.query(
      `UPDATE section_attempts sa SET correct = sub.correct, total = sub.total
       FROM (
         SELECT q.section_id,
                count(*) FILTER (WHERE aa.is_correct)::int AS correct,
                count(*)::int AS total
         FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
         WHERE aa.attempt_id = $1
         GROUP BY q.section_id
       ) sub
       WHERE sa.attempt_id = $1 AND sa.section_id = sub.section_id
         ${sectionId === undefined ? "" : "AND sa.section_id = $2"}`,
      sectionId === undefined ? [attempt.id] : [attempt.id, sectionId],
    );
  }

  async function buildResult(
    db: Db,
    attempt: AttemptRow,
  ): Promise<AttemptResult> {
    if (
      !attempt.finished_at ||
      attempt.raw_score === null ||
      attempt.total === null ||
      attempt.scaled_score === null
    ) {
      throw fail(409, "ATTEMPT_NOT_FINISHED", "Tes belum selesai");
    }
    const sections = await loadSections(db, attempt);
    const questions = await loadQuestions(db, attempt.id);

    const resultSections = sections.map((s) => {
      const correct = s.correct ?? 0;
      return {
        sectionId: s.section_id,
        name: s.name,
        correct,
        total: s.total,
        percent: s.total > 0 ? Math.round((correct / s.total) * 100) : 0,
      };
    });
    // Bagian terlemah = persen terendah; kalau sama, yang urutannya lebih awal.
    const weakest = resultSections.reduce<
      (typeof resultSections)[number] | null
    >((min, s) => (min === null || s.percent < min.percent ? s : min), null);

    return {
      attemptId: attempt.id,
      setId: attempt.set_id,
      startedAt: attempt.started_at.toISOString(),
      finishedAt: attempt.finished_at.toISOString(),
      rawScore: attempt.raw_score,
      total: attempt.total,
      scaledScore: attempt.scaled_score,
      level: levelOf(attempt.scaled_score),
      sections: resultSections,
      weakestSectionId: weakest?.sectionId ?? null,
      cardsCreated: attempt.cards_created,
      questions: questions.map((q) => ({
        id: q.id,
        sectionId: q.section_id,
        orderNo: q.order_no,
        groupNo: q.group_no,
        type: q.type,
        label: q.label,
        prompt: q.prompt,
        options: q.options,
        chosen: q.chosen,
        answer: q.answer,
        isCorrect: q.is_correct === true,
        explanation: q.explanation,
      })),
    };
  }

  const service = {
    /**
     * Daftar paket simulasi yang sudah dipublish (SIMULATION_LIST_PAGE_SIZE per pemuatan, urut setId),
     * plus boleh tidaknya user mulai tes sekarang. Tanpa before/after daftar dibuka di simulasi
     * pertama yang belum pernah diselesaikan user; kalau semuanya sudah, dibuka di akhir.
     */
    async list(
      userId: string,
      query: SimulationListQuery = {},
    ): Promise<SimulationList> {
      if (query.before !== undefined && query.after !== undefined) {
        throw app.httpErrors.badRequest("Pakai salah satu: before atau after");
      }
      const premium = await isPremium(app.pg, userId);
      const blockedBy = await startBlock(app.pg, userId, premium);
      const size = SIMULATION_LIST_PAGE_SIZE;
      const published = `qs.kind = 'simulasi' AND qs.status = 'published'`;

      type Row = {
        id: string;
        title: string | null;
        time_limit_sec: number | null;
        sections: {
          sectionId: number;
          orderNo: number;
          name: string;
          totalQuestions: number;
        }[];
        attempt_count: number;
        best_score: number | null;
        last_id: string | null;
        last_finished_at: Date | null;
        last_raw: number | null;
        last_total: number | null;
        last_score: number | null;
      };
      const page = async (
        cond: string,
        order: "ASC" | "DESC",
        limit: number,
        value: string,
      ) => {
        const { rows } = await app.pg.query<Row>(
          `SELECT qs.id, qs.title, qs.time_limit_sec,
                  COALESCE((
                    SELECT json_agg(json_build_object(
                             'sectionId', es.id, 'orderNo', es.order_no,
                             'name', es.name, 'totalQuestions', sc.n
                           ) ORDER BY es.order_no)
                    FROM (SELECT section_id, count(*)::int AS n FROM questions
                          WHERE set_id = qs.id GROUP BY section_id) sc
                    JOIN exam_sections es ON es.id = sc.section_id
                  ), '[]'::json) AS sections,
                  st.attempt_count, st.best_score,
                  la.id AS last_id, la.finished_at AS last_finished_at,
                  la.raw_score AS last_raw, la.total AS last_total, la.scaled_score AS last_score
           FROM question_sets qs
           CROSS JOIN LATERAL (
             SELECT count(*)::int AS attempt_count, max(ta.scaled_score) AS best_score
             FROM test_attempts ta
             WHERE ta.user_id = $1 AND ta.set_id = qs.id AND ta.finished_at IS NOT NULL
           ) st
           LEFT JOIN LATERAL (
             SELECT ta.id, ta.finished_at, ta.raw_score, ta.total, ta.scaled_score FROM test_attempts ta
             WHERE ta.user_id = $1 AND ta.set_id = qs.id AND ta.finished_at IS NOT NULL
             ORDER BY ta.finished_at DESC LIMIT 1
           ) la ON true
           WHERE ${published} AND ${cond}
           ORDER BY qs.id ${order}
           LIMIT ${limit}`,
          [userId, value],
        );
        return order === "DESC" ? rows.reverse() : rows;
      };

      let rows: Row[];
      if (query.after !== undefined) {
        rows = await page("qs.id > $2", "ASC", size, query.after);
      } else if (query.before !== undefined) {
        rows = await page("qs.id < $2", "DESC", size, query.before);
      } else {
        const { rows: first } = await app.pg.query<{ id: string }>(
          `SELECT qs.id FROM question_sets qs
           WHERE ${published}
             AND NOT EXISTS (
               SELECT 1 FROM test_attempts ta
               WHERE ta.user_id = $1 AND ta.set_id = qs.id AND ta.finished_at IS NOT NULL
             )
           ORDER BY qs.id LIMIT 1`,
          [userId],
        );
        const anchor = first[0]?.id ?? null;
        if (anchor === null) {
          // Semua sudah pernah dikerjakan (atau belum ada simulasi): buka di akhir daftar.
          rows = await page("$2::text IS NOT NULL", "DESC", size, "");
        } else {
          const forward = await page("qs.id >= $2", "ASC", size, anchor);
          const back =
            forward.length < size
              ? await page("qs.id < $2", "DESC", size - forward.length, anchor)
              : [];
          rows = [...back, ...forward];
        }
      }

      let prevCursor: string | null = null;
      let nextCursor: string | null = null;
      const firstRow = rows[0];
      const lastRow = rows[rows.length - 1];
      if (firstRow && lastRow) {
        const { rows: more } = await app.pg.query<{
          has_prev: boolean;
          has_next: boolean;
        }>(
          `SELECT bool_or(qs.id < $1) AS has_prev, bool_or(qs.id > $2) AS has_next
           FROM question_sets qs WHERE ${published}`,
          [firstRow.id, lastRow.id],
        );
        if (more[0]?.has_prev) prevCursor = firstRow.id;
        if (more[0]?.has_next) nextCursor = lastRow.id;
      }

      return {
        canStart: blockedBy === null,
        blockedBy,
        paidWith: premium ? "premium" : "ticket",
        simulations: rows.map((r) => ({
          setId: r.id,
          title: r.title,
          totalQuestions: r.sections.reduce(
            (sum, x) => sum + x.totalQuestions,
            0,
          ),
          sections: r.sections,
          timeLimitSec:
            r.time_limit_sec && r.time_limit_sec > 0
              ? r.time_limit_sec
              : DEFAULT_TIME_LIMIT_SEC,
          attemptCount: r.attempt_count,
          bestScore: r.best_score,
          lastAttempt:
            r.last_id &&
            r.last_finished_at &&
            r.last_raw !== null &&
            r.last_total !== null &&
            r.last_score !== null
              ? {
                  attemptId: r.last_id,
                  finishedAt: r.last_finished_at.toISOString(),
                  rawScore: r.last_raw,
                  total: r.last_total,
                  scaledScore: r.last_score,
                }
              : null,
        })),
        prevCursor,
        nextCursor,
      };
    },

    /**
     * Mulai tes. Semua baris section_attempts dan attempt_answers dibuat di awal.
     * Kiriman ulang dengan clientId yang sama mengembalikan tes yang sama (created = false).
     */
    async start(
      userId: string,
      setId: string,
      clientId: string,
    ): Promise<{ created: boolean; state: AttemptState }> {
      const existing = await app.pg.query<{ id: string; user_id: string }>(
        "SELECT id, user_id FROM test_attempts WHERE client_id = $1",
        [clientId],
      );
      if (existing.rows[0]) {
        const row = existing.rows[0];
        if (row.user_id !== userId) {
          throw fail(409, "CLIENT_ID_CONFLICT", "clientId sudah dipakai");
        }
        const attempt = await loadAttempt(app.pg, userId, row.id);
        if (attempt.finished_at)
          throw fail(409, "ATTEMPT_FINISHED", "Tes ini sudah selesai");
        return { created: false, state: await buildState(app.pg, attempt) };
      }

      try {
        return await withTransaction(async (client) => {
          const { rows: sets } = await client.query<{
            time_limit_sec: number | null;
            total: number;
            unsectioned: number;
          }>(
            `SELECT qs.time_limit_sec,
                    count(q.id)::int AS total,
                    count(q.id) FILTER (WHERE q.section_id IS NULL)::int AS unsectioned
             FROM question_sets qs LEFT JOIN questions q ON q.set_id = qs.id
             WHERE qs.id = $1 AND qs.kind = 'simulasi' AND qs.status = 'published'
             GROUP BY qs.id`,
            [setId],
          );
          const set = sets[0];
          if (!set)
            throw fail(
              404,
              "SIMULATION_NOT_FOUND",
              `Simulasi "${setId}" tidak ditemukan`,
            );
          if (set.total === 0 || set.unsectioned > 0) {
            throw fail(
              409,
              "SIMULATION_INVALID",
              "Paket simulasi belum lengkap (soal kosong atau tanpa bagian)",
            );
          }

          const premium = await isPremium(client, userId);
          const blocked = await startBlock(client, userId, premium);
          if (blocked === "TICKET_REQUIRED") {
            throw fail(
              402,
              blocked,
              "Butuh tiket atau Premium untuk mengerjakan simulasi",
            );
          }
          if (blocked === "ATTEMPT_IN_PROGRESS") {
            throw fail(409, blocked, "Masih ada tes yang sedang berjalan");
          }
          if (blocked === "DAILY_LIMIT") {
            throw fail(
              409,
              blocked,
              "Simulasi hanya bisa dikerjakan sekali sehari",
            );
          }

          const limit =
            set.time_limit_sec && set.time_limit_sec > 0
              ? set.time_limit_sec
              : DEFAULT_TIME_LIMIT_SEC;
          const { rows } = await client.query<AttemptRow>(
            `INSERT INTO test_attempts (user_id, set_id, client_id, paid_with, deadline)
             VALUES ($1, $2, $3, $4, now() + make_interval(secs => $5))
             RETURNING id, user_id, set_id, started_at, deadline, finished_at,
                       raw_score, total, scaled_score, cards_created`,
            [userId, setId, clientId, premium ? "premium" : "ticket", limit],
          );
          const attempt = rows[0]!;

          // Bagian yang punya soal di paket ini, urut order_no; bagian pertama langsung aktif.
          await client.query(
            `INSERT INTO section_attempts (attempt_id, section_id, started_at)
             SELECT $1, es.id, CASE WHEN row_number() OVER (ORDER BY es.order_no) = 1 THEN now() END
             FROM exam_sections es
             WHERE es.id IN (SELECT DISTINCT section_id FROM questions WHERE set_id = $2)`,
            [attempt.id, setId],
          );
          await client.query(
            `INSERT INTO attempt_answers (attempt_id, question_id)
             SELECT $1, id FROM questions WHERE set_id = $2`,
            [attempt.id, setId],
          );

          return { created: true, state: await buildState(client, attempt) };
        });
      } catch (error) {
        const pg = error as { code?: string; constraint?: string };
        if (
          pg.code === "23505" &&
          pg.constraint === "test_attempts_one_active_per_user"
        ) {
          throw fail(
            409,
            "ATTEMPT_IN_PROGRESS",
            "Masih ada tes yang sedang berjalan",
          );
        }
        if (
          pg.code === "23505" &&
          pg.constraint === "test_attempts_client_id_key"
        ) {
          // Balapan dua kiriman dengan clientId sama: ambil tes yang sudah dibuat.
          return service.start(userId, setId, clientId);
        }
        throw error;
      }
    },

    /**
     * Tes yang sedang berjalan, untuk dibuka lagi setelah keluar/refresh.
     * Kalau waktunya sudah habis, mengembalikan { expiredAttemptId } dan handler membalas 409.
     */
    async getActive(
      userId: string,
    ): Promise<AttemptState | { expiredAttemptId: string }> {
      const { rows } = await app.pg.query<{ id: string }>(
        "SELECT id FROM test_attempts WHERE user_id = $1 AND finished_at IS NULL",
        [userId],
      );
      if (!rows[0])
        throw fail(
          404,
          "NO_ACTIVE_ATTEMPT",
          "Tidak ada tes yang sedang berjalan",
        );
      const attempt = await loadAttempt(app.pg, userId, rows[0].id);
      if (isExpired(attempt)) return { expiredAttemptId: attempt.id };
      return buildState(app.pg, attempt);
    },

    /** Simpan / ganti satu jawaban. Dinilai langsung, hasilnya tidak dikirim ke client. */
    async saveAnswer(
      userId: string,
      attemptId: string,
      questionId: number,
      input: SaveAnswerBody,
    ): Promise<void> {
      await withTransaction(async (client) => {
        // Kunci attempt supaya tidak balapan dengan penguncian bagian / penyelesaian tes.
        const attempt = await loadAttempt(client, userId, attemptId, true);
        assertRunning(attempt);

        const { rows } = await client.query<{
          options: unknown;
          answer: { index?: unknown } | null;
          started_at: Date | null;
          locked_at: Date | null;
        }>(
          `SELECT q.options, q.answer, sa.started_at, sa.locked_at
           FROM attempt_answers aa
           JOIN questions q ON q.id = aa.question_id
           JOIN section_attempts sa ON sa.attempt_id = aa.attempt_id AND sa.section_id = q.section_id
           WHERE aa.attempt_id = $1 AND aa.question_id = $2`,
          [attempt.id, questionId],
        );
        const q = rows[0];
        if (!q)
          throw fail(
            404,
            "QUESTION_NOT_IN_ATTEMPT",
            `Soal ${questionId} tidak ada di tes ini`,
          );
        if (!q.started_at || q.locked_at) {
          throw fail(
            409,
            "SECTION_NOT_ACTIVE",
            "Soal ini bukan di bagian yang sedang dikerjakan",
          );
        }
        const optionCount = Array.isArray(q.options) ? q.options.length : 0;
        if (input.answer.index >= optionCount) {
          throw app.httpErrors.badRequest(
            `answer.index harus di antara 0 dan ${optionCount - 1}`,
          );
        }

        await client.query(
          `UPDATE attempt_answers
           SET chosen = $3, is_correct = $4, time_ms = $5, answered_at = now()
           WHERE attempt_id = $1 AND question_id = $2`,
          [
            attempt.id,
            questionId,
            JSON.stringify({ index: input.answer.index }),
            q.answer?.index === input.answer.index,
            input.timeMs ?? null,
          ],
        );
      });
    },

    /**
     * Kunci bagian yang sedang aktif lalu buka bagian berikutnya.
     * Idempoten: bagian yang sudah terkunci dikembalikan apa adanya.
     */
    async finishSection(
      userId: string,
      attemptId: string,
      sectionId: number,
    ): Promise<AttemptState> {
      return withTransaction(async (client) => {
        const attempt = await loadAttempt(client, userId, attemptId, true);
        const sections = await loadSections(client, attempt);
        const section = sections.find((s) => s.section_id === sectionId);
        if (!section)
          throw fail(
            404,
            "SECTION_NOT_IN_ATTEMPT",
            `Bagian ${sectionId} tidak ada di tes ini`,
          );

        if (sectionStatus(section) === "locked")
          return buildState(client, attempt); // kiriman ulang
        assertRunning(attempt);
        if (sectionStatus(section) !== "active") {
          throw fail(409, "SECTION_NOT_ACTIVE", "Bagian ini belum dimulai");
        }

        await client.query(
          "UPDATE section_attempts SET locked_at = now() WHERE attempt_id = $1 AND section_id = $2",
          [attempt.id, sectionId],
        );
        await scoreSections(client, attempt, sectionId);

        const next = sections.find((s) => sectionStatus(s) === "waiting");
        if (next) {
          await client.query(
            "UPDATE section_attempts SET started_at = now() WHERE attempt_id = $1 AND section_id = $2",
            [attempt.id, next.section_id],
          );
        }
        return buildState(client, attempt);
      });
    },

    /**
     * Selesaikan tes: kunci semua bagian, hitung skor, dan (Premium) buat kartu dari soal yang salah.
     * Bisa dipanggil setelah deadline. Idempoten: tes yang sudah selesai langsung mengembalikan hasil.
     */
    async finish(userId: string, attemptId: string): Promise<AttemptResult> {
      return withTransaction(async (client) => {
        let attempt = await loadAttempt(client, userId, attemptId, true);
        if (attempt.finished_at) return buildResult(client, attempt);

        await client.query(
          `UPDATE section_attempts
           SET started_at = COALESCE(started_at, now()), locked_at = COALESCE(locked_at, now())
           WHERE attempt_id = $1`,
          [attempt.id],
        );
        await scoreSections(client, attempt);

        const { rows: score } = await client.query<{
          raw: number;
          total: number;
        }>(
          `SELECT count(*) FILTER (WHERE is_correct)::int AS raw, count(*)::int AS total
           FROM attempt_answers WHERE attempt_id = $1`,
          [attempt.id],
        );
        const raw = score[0]?.raw ?? 0;
        const total = score[0]?.total ?? 0;

        // Soal salah jadi kartu: fitur Premium (dicek saat tes selesai). Soal yang tidak dijawab dilewati.
        let cardsCreated = 0;
        if (await isPremium(client, userId)) {
          const { rows: wrong } = await client.query<{ question_id: number }>(
            `SELECT aa.question_id FROM attempt_answers aa
             JOIN questions q ON q.id = aa.question_id
             WHERE aa.attempt_id = $1 AND aa.is_correct = false
             ORDER BY q.order_no`,
            [attempt.id],
          );
          cardsCreated = await flashcard.addQuestionCards(
            client,
            userId,
            wrong.map((w) => w.question_id),
          );
        }

        const { rows } = await client.query<AttemptRow>(
          `UPDATE test_attempts
           SET finished_at = now(), raw_score = $2, total = $3, scaled_score = $4, cards_created = $5
           WHERE id = $1
           RETURNING id, user_id, set_id, started_at, deadline, finished_at,
                     raw_score, total, scaled_score, cards_created`,
          [attempt.id, raw, total, scaledScore(raw, total), cardsCreated],
        );
        attempt = rows[0]!;
        return buildResult(client, attempt);
      });
    },

    /** Hasil tes yang sudah selesai, lengkap dengan kunci jawaban dan pembahasan. */
    async getResult(userId: string, attemptId: string): Promise<AttemptResult> {
      const attempt = await loadAttempt(app.pg, userId, attemptId);
      return buildResult(app.pg, attempt);
    },
  };

  return service;
}

export type SimulationService = ReturnType<typeof createSimulationService>;
