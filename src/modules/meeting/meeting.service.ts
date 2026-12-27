import type { FastifyInstance } from "fastify";
import type { FlashcardService } from "../flashcard/flashcard.service.js";
import type { KanaService } from "../kana/kana.service.js";
import type { KanjiService } from "../kanji/kanji.service.js";
import type { QuestionService } from "../question/question.service.js";
import type { StoryService } from "../story/story.service.js";
import type {
  CompleteStepBody,
  Meeting,
  MeetingLearnType,
  MeetingLearningContent,
  MeetingParams,
  MeetingProgress,
  MeetingStatus,
  CreateProgressBody,
  MeetingQuota,
  MeetingWithProgress,
  SimplerMeeting,
} from "./meeting.schema.js";
import type { QuestionSet } from "../question/question.schema.js";
import type { Story } from "../story/story.schema.js";

// ---- Kuota meeting harian ("kuota sehat") ---------------------------------------
// Semakin banyak kartu yang direview hari ini, semakin sedikit meeting baru yang boleh dibuka.
// Angka dari usulan bisnis (simulasi FSRS); ubah di sini.
export const MEETING_QUOTA_RULES: readonly {
  maxLoad: number;
  meetings: number;
}[] = [
  { maxLoad: 29, meetings: 3 }, // beban < 30
  { maxLoad: 49, meetings: 2 }, // beban 30-49
  { maxLoad: Number.POSITIVE_INFINITY, meetings: 1 }, // beban >= 50
];

export function meetingQuotaForLoad(reviewLoad: number): number {
  return (
    MEETING_QUOTA_RULES.find((r) => reviewLoad <= r.maxLoad)?.meetings ?? 1
  );
}

type Phase = {
  id: number;
  name: string;
  subtitle: string | null;
};

const toPhase = (row: MeetingRow): Phase => {
  return {
    id: row.phase_id,
    name: row.phase_name,
    subtitle: row.phase_subtitle,
  };
};

type MeetingRow = {
  id: string;
  phase_id: number;
  phase_name: string;
  phase_subtitle: string | null;
  title: string;
  learn_type: MeetingLearnType | null;
  kana_group_key: string | null;
  new_chars: string | null;
  status: MeetingStatus;
};

const MEETING_SELECT = `
  SELECT
    m.id,
    p.id AS phase_id,
    p.level AS phase_name,
    NULL::text AS phase_subtitle,
    m.title,
    m.learn_type,
    m.kana_group_key,
    CASE
      WHEN m.learn_type = 'kanji' THEN (
        SELECT string_agg(mk.kanji_char, '' ORDER BY mk.order_no)
        FROM meeting_kanji mk
        WHERE mk.meeting_id = m.id
      )
      WHEN m.learn_type = 'kana' THEN (
        SELECT string_agg(k.char, '' ORDER BY k.order_no)
        FROM kana k
        WHERE k.group_key = m.kana_group_key
      )
      ELSE NULL
    END AS new_chars,
    m.status
  FROM meetings m
  JOIN phases p ON p.id = m.phase_id
`;

type MeetingRelatedData = {
  learningContent: MeetingLearningContent;
  story: Story | null;
  exercises: {
    afterLearning: QuestionSet | null;
    afterStory: QuestionSet | null;
  };
};

function toMeeting(row: MeetingRow, related: MeetingRelatedData): Meeting {
  return {
    id: row.id,
    phase: toPhase(row),
    title: row.title,
    status: row.status,
    learnType: row.learn_type,
    newChars: row.new_chars,
    learningContent: related.learningContent,
    story: related.story,
    exercises: related.exercises,
  };
}

function toSimplerMeeting(
  row: MeetingRow,
  story: SimplerMeeting["story"],
): SimplerMeeting {
  return {
    id: row.id,
    phase: {
      id: row.phase_id,
      name: row.phase_name,
      subtitle: row.phase_subtitle,
    },
    title: row.title,
    status: row.status,
    learnType: row.learn_type,
    newChars: row.new_chars,
    story,
  };
}

type MeetingKanjiRow = {
  kanji_char: string;
};

type StoryIdRow = { id: string };
type QuestionSetIdRow = { id: string };

type MeetingDependencies = {
  kana: KanaService;
  kanji: KanjiService;
  story: StoryService;
  question: QuestionService;
  flashcard: FlashcardService;
};

type MeetingProgressRow = {
  user_id: string;
  meeting_id: string;
  started_on: string;
  learn_done_at: Date | null;
  story_done_at: Date | null;
  exercise_done_at: Date | null;
  updated_at: string;
};

function toMeetingProgress(row: MeetingProgressRow): MeetingProgress {
  return {
    startedOn: row.started_on,
    learnDoneAt: row.learn_done_at?.toISOString() ?? null,
    storyDoneAt: row.story_done_at?.toISOString() ?? null,
    exerciseDoneAt: row.exercise_done_at?.toISOString() ?? null,
  };
}

function toMeetingWithProgress(
  meeting: Meeting,
  progress: MeetingProgress,
): MeetingWithProgress {
  return {
    meeting,
    progress,
  };
}

export function createMeetingService(
  app: FastifyInstance,
  { kana, kanji, story, question, flashcard }: MeetingDependencies,
) {
  async function getKanaLearningContent(meeting: MeetingRow) {
    if (meeting.kana_group_key === null) {
      throw app.httpErrors.internalServerError(
        `Meeting "${meeting.id}" has learn_type "kana" but no kana_group_key`,
      );
    }
    return {
      type: "kana" as const,
      group: await kana.getKanaGroupByKey({ key: meeting.kana_group_key }),
    };
  }

  async function getKanjiLearningContent(meeting: MeetingRow) {
    const { rows } = await app.pg.query<MeetingKanjiRow>(
      `
      SELECT
        kanji_char
      FROM
        meeting_kanji
      WHERE
        meeting_id = $1
      ORDER BY
        order_no;
      `,
      [meeting.id],
    );
    return {
      type: "kanji" as const,
      kanji: await kanji.getByChars(rows.map((row) => row.kanji_char)),
    };
  }

  async function getMeetingRelatedData(
    meeting: MeetingRow,
  ): Promise<MeetingRelatedData> {
    const learningContentPromise =
      meeting.learn_type === "kana"
        ? getKanaLearningContent(meeting)
        : meeting.learn_type === "kanji"
          ? getKanjiLearningContent(meeting)
          : Promise.resolve(null);

    const expectedQuestionSetIds = [
      `ex_${meeting.id}_c`,
      `ex_${meeting.id}_as`,
    ];
    const [learningContent, storyRows, questionSetRows] = await Promise.all([
      learningContentPromise,
      app.pg.query<StoryIdRow>(
        `SELECT s.id
         FROM stories s
         JOIN meetings m ON m.id = s.meeting_id
         WHERE s.meeting_id = $1 AND m.status = 'published'`,
        [meeting.id],
      ),
      app.pg.query<QuestionSetIdRow>(
        `SELECT qs.id
         FROM question_sets qs
         JOIN meetings m ON m.id = qs.meeting_id
         WHERE qs.meeting_id = $1
           AND qs.id = ANY($2::text[])
           AND m.status = 'published'`,
        [meeting.id, expectedQuestionSetIds],
      ),
    ]);
    const storyId = storyRows.rows[0]?.id;
    const questionSetIds = new Set(questionSetRows.rows.map((row) => row.id));
    const [storyData, afterLearning, afterStory] = await Promise.all([
      storyId ? story.getStoryById({ id: storyId }) : Promise.resolve(null),
      questionSetIds.has(expectedQuestionSetIds[0]!)
        ? question.getQuestionBySetId({ set_id: expectedQuestionSetIds[0]! })
        : Promise.resolve(null),
      questionSetIds.has(expectedQuestionSetIds[1]!)
        ? question.getQuestionBySetId({ set_id: expectedQuestionSetIds[1]! })
        : Promise.resolve(null),
    ]);

    return {
      learningContent,
      story: storyData,
      exercises: { afterLearning, afterStory },
    };
  }

  const service = {
    async getMeetingById(
      input: MeetingParams,
      userId: string,
    ): Promise<MeetingWithProgress> {
      const { rows } = await app.pg.query<MeetingRow>(
        `
        ${MEETING_SELECT}
        WHERE
          m.id = $1
          AND m.status = 'published';
        `,
        [input.id],
      );
      const meeting = rows[0];
      if (!meeting) {
        throw app.httpErrors.notFound(`Meeting "${input.id}" not found`);
      }

      const { rows: progressRows } = await app.pg.query<MeetingProgressRow>(
        `
        SELECT
          user_id,
          meeting_id,
          started_on,
          learn_done_at,
          story_done_at,
          exercise_done_at,
          updated_at
        FROM
          user_meeting_progress
        WHERE
          user_id = $1
          AND meeting_id = $2;
        `,
        [userId, input.id],
      );
      const progress = progressRows[0];
      if (!progress) {
        throw app.httpErrors.notFound(
          `Progress for user "${userId}" and meeting "${input.id}" not found`,
        );
      }

      const related = await getMeetingRelatedData(meeting);
      const meetingProgress = toMeetingProgress(progress);
      return toMeetingWithProgress(
        toMeeting(meeting, related),
        meetingProgress,
      );
    },
    /** Mulai meeting, lalu langsung kembalikan isi meeting + progress (sama seperti GET /meetings/:id). */
    /**
     * Kuota meeting hari ini (waktu server DB).
     * - Kartu yang jatuh tempo harus dikerjakan dulu.
     * - Kuota tergantung beban review hari ini; meeting dihitung saat selesai.
     *   Karena hanya boleh satu meeting berjalan, cek di awal sudah cukup.
     */
    async getQuota(userId: string): Promise<MeetingQuota> {
      const [pendingReviews, reviewLoad, done] = await Promise.all([
        flashcard.countPending(userId),
        flashcard.countReviewedToday(userId),
        app.pg.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM user_meeting_progress
           WHERE user_id = $1
             AND learn_done_at IS NOT NULL AND story_done_at IS NOT NULL
             AND exercise_done_at IS NOT NULL
             AND GREATEST(learn_done_at, story_done_at, exercise_done_at) >= date_trunc('day', now())`,
          [userId],
        ),
      ]);
      const meetingsDone = done.rows[0]?.n ?? 0;
      const meetingsMax = meetingQuotaForLoad(reviewLoad);
      return {
        pendingReviews,
        reviewLoad,
        meetingsDone,
        meetingsMax,
        canStart: pendingReviews === 0 && meetingsDone < meetingsMax,
      };
    },

    async createProgress(
      input: CreateProgressBody,
    ): Promise<MeetingWithProgress> {
      const { rows: meetings } = await app.pg.query<{ id: string }>(
        `SELECT id FROM meetings WHERE id = $1 AND status = 'published'`,
        [input.meetingId],
      );
      if (meetings.length === 0) {
        throw app.httpErrors.notFound(`Meeting "${input.meetingId}" not found`);
      }

      // checks if user still has other meeting on progress
      let { rows } = await app.pg.query<MeetingProgressRow>(
        `
          select
            *
          from
            user_meeting_progress ump 
          where
            ump.user_id = $1 and 
            (ump.learn_done_at is null or 
            ump.story_done_at is null or
            ump.exercise_done_at is null);
        `,
        [input.userId],
      );

      if (rows.length > 0) {
        throw app.httpErrors.conflict(
          `User "${input.userId}" already has a meeting in progress`,
        );
      }

      const quota = await service.getQuota(input.userId);
      if (quota.pendingReviews > 0) {
        throw Object.assign(
          app.httpErrors.conflict(
            `Selesaikan ${quota.pendingReviews} ulangan flashcard dulu sebelum mulai meeting baru`,
          ),
          { code: "REVIEWS_PENDING" },
        );
      }
      if (quota.meetingsDone >= quota.meetingsMax) {
        throw Object.assign(
          app.httpErrors.conflict(
            `Kuota meeting hari ini sudah penuh (${quota.meetingsDone}/${quota.meetingsMax})`,
          ),
          { code: "MEETING_QUOTA_FULL" },
        );
      }

      ({ rows } = await app.pg.query<MeetingProgressRow>(
        `
        INSERT INTO user_meeting_progress (user_id, meeting_id, started_on)
        VALUES ($1, $2, NOW())
        ON CONFLICT (user_id, meeting_id) DO NOTHING
        RETURNING user_id, meeting_id, started_on, learn_done_at, story_done_at, exercise_done_at;
        `,
        [input.userId, input.meetingId],
      ));

      if (rows.length === 0 || !rows[0]) {
        throw app.httpErrors.conflict(
          `Progress for user "${input.userId}" and meeting "${input.meetingId}" already exists`,
        );
      }

      return service.getMeetingById({ id: input.meetingId }, input.userId);
    },
    async completeStep(input: CompleteStepBody): Promise<MeetingProgress> {
      // Update progress dan pembuatan kartu dalam satu transaksi: kalau salah satu
      // gagal, dua-duanya batal.
      return app.pg.transact(async (client) => {
        const { rows } = await client.query<MeetingProgressRow>(
          `
          UPDATE user_meeting_progress
          SET learn_done_at = CASE WHEN $1 THEN NOW() ELSE learn_done_at END,
              story_done_at = CASE WHEN $2 THEN NOW() ELSE story_done_at END,
              exercise_done_at = CASE WHEN $3 THEN NOW() ELSE exercise_done_at END
          WHERE user_id = $4
            AND meeting_id = $5
            AND EXISTS (
              SELECT 1
              FROM meetings m
              WHERE m.id = user_meeting_progress.meeting_id
                AND m.status = 'published'
            )
          RETURNING user_id, meeting_id, started_on, learn_done_at, story_done_at, exercise_done_at;
          `,
          [
            input.step === "learn",
            input.step === "story",
            input.step === "exercise",
            input.userId,
            input.meetingId,
          ],
        );

        const row = rows[0];
        if (!row) {
          throw app.httpErrors.notFound(
            `Progress for user "${input.userId}" and meeting "${input.meetingId}" not found`,
          );
        }

        // Meeting selesai (semua step terisi, dicek dari database) → buat flashcard.
        if (row.learn_done_at && row.story_done_at && row.exercise_done_at) {
          await flashcard.addMeetingCards(
            client,
            input.userId,
            input.meetingId,
          );
        }

        return toMeetingProgress(row);
      });
    },

    async getNextMeeting(userId: string): Promise<SimplerMeeting> {
      const { rows: meetingRows } = await app.pg.query<MeetingRow>(
        `
        WITH incomplete AS (
          SELECT m.id, m.order_no
          FROM user_meeting_progress ump
          JOIN meetings m ON m.id = ump.meeting_id
          WHERE ump.user_id = $1
            AND m.status = 'published'
            AND (
              ump.learn_done_at IS NULL
              OR ump.story_done_at IS NULL
              OR ump.exercise_done_at IS NULL
            )
          ORDER BY m.order_no
          LIMIT 1
        ),
        last_completed AS (
          SELECT MAX(m.order_no) AS order_no
          FROM user_meeting_progress ump
          JOIN meetings m ON m.id = ump.meeting_id
          WHERE ump.user_id = $1
            AND m.status = 'published'
            AND ump.learn_done_at IS NOT NULL
            AND ump.story_done_at IS NOT NULL
            AND ump.exercise_done_at IS NOT NULL
        )
        ${MEETING_SELECT}
        WHERE
          m.status = 'published'
          AND (
            m.id = (SELECT id FROM incomplete)
            OR (
              NOT EXISTS (SELECT 1 FROM incomplete)
              AND m.order_no > COALESCE(
                (SELECT order_no FROM last_completed),
                0
              )
            )
          )
        ORDER BY
          CASE WHEN m.id = (SELECT id FROM incomplete) THEN 0 ELSE 1 END,
          m.order_no
        LIMIT 1;
        `,
        [userId],
      );
      const meeting_ = meetingRows[0];
      if (!meeting_) {
        throw app.httpErrors.notFound(
          `No upcoming meeting found for user "${userId}"`,
        );
      }
      const { rows: storyRows } = await app.pg.query<StoryIdRow>(
        `SELECT s.id
         FROM stories s
         JOIN meetings m ON m.id = s.meeting_id
         WHERE s.meeting_id = $1 AND m.status = 'published'`,
        [meeting_.id],
      );
      const storyId = storyRows[0]?.id;
      if (storyId === undefined) {
        throw app.httpErrors.internalServerError(
          `Published meeting "${meeting_.id}" has no story`,
        );
      }
      const simplerStory = await story.getSimplerStoryById({
        id: storyId,
      });
      return toSimplerMeeting(meeting_, simplerStory);
    },
    async getMeetingByPhaseId(id: number): Promise<SimplerMeeting[]> {
      const { rows: meetingRows } = await app.pg.query<MeetingRow>(
        `
        ${MEETING_SELECT}
        WHERE
          m.status = 'published'
          AND m.phase_id = $1;
        `,
        [id],
      );

      return meetingRows.map((row) => toSimplerMeeting(row, null));
    },
  };
  return service;
}

export type MeetingService = ReturnType<typeof createMeetingService>;
