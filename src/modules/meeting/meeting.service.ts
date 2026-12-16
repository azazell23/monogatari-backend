import type { FastifyInstance } from "fastify";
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
  MeetingWithProgress,
  SimplerMeeting,
} from "./meeting.schema.js";
import type { QuestionSet } from "../question/question.schema.js";
import type { Story } from "../story/story.schema.js";

type phaseId = 1 | 2 | 3;

type Phase = {
  id: phaseId;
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
  phase_id: phaseId;
  phase_name: string;
  phase_subtitle: string | null;
  title: string;
  subtitle: string | null;
  learn_type: MeetingLearnType | null;
  kana_group_key: string | null;
  story_id: string | null;
  new_chars: string | null;
  exercise_set_id: string | null;
  status: MeetingStatus;
};

type MeetingRelatedData = {
  learningContent: MeetingLearningContent;
  story: Story | null;
  exercise: QuestionSet | null;
};

function toMeeting(row: MeetingRow, related: MeetingRelatedData): Meeting {
  return {
    id: row.id,
    phase: toPhase(row),
    title: row.title,
    subtitle: row.subtitle,
    status: row.status,
    learnType: row.learn_type,
    newChars: row.new_chars,
    learningContent: related.learningContent,
    story: related.story,
    exercise: related.exercise,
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
    subtitle: row.subtitle,
    status: row.status,
    learnType: row.learn_type,
    newChars: row.new_chars,
    story,
  };
}

type MeetingKanjiRow = {
  kanji_char: string;
};

type MeetingDependencies = {
  kana: KanaService;
  kanji: KanjiService;
  story: StoryService;
  question: QuestionService;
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
  { kana, kanji, story, question }: MeetingDependencies,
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

    const [learningContent, storyData, exercise] = await Promise.all([
      learningContentPromise,
      meeting.story_id
        ? story.getStoryById({ id: meeting.story_id })
        : Promise.resolve(null),
      meeting.exercise_set_id
        ? question.getQuestionBySetId({ set_id: meeting.exercise_set_id })
        : Promise.resolve(null),
    ]);

    return {
      learningContent,
      story: storyData,
      exercise,
    };
  }

  return {
    async getMeetingById(
      input: MeetingParams,
      userId: string,
    ): Promise<MeetingWithProgress> {
      const { rows } = await app.pg.query<MeetingRow>(
        `
        SELECT
          m.id,
          p.id AS phase_id,
          p.name AS phase_name,
          p.subtitle AS phase_subtitle,
          m.title,
          m.subtitle,
          m.learn_type,
          m.kana_group_key,
          m.story_id,
          m.new_chars,
          m.exercise_set_id,
          m.status
        FROM
          meetings m
        JOIN
          phases p ON p.id = m.phase_id
        WHERE
          m.id = $1;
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
    async createProgress(input: CreateProgressBody): Promise<MeetingProgress> {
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

      return toMeetingProgress(rows[0]);
    },
    async completeStep(input: CompleteStepBody): Promise<MeetingProgress> {
      let { rows } = await app.pg.query<MeetingProgressRow>(
        `
        UPDATE user_meeting_progress
        SET learn_done_at = CASE WHEN $1 THEN NOW() ELSE learn_done_at END,
            story_done_at = CASE WHEN $2 THEN NOW() ELSE story_done_at END,
            exercise_done_at = CASE WHEN $3 THEN NOW() ELSE exercise_done_at END
        WHERE user_id = $4 AND meeting_id = $5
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

      if (rows.length === 0 || !rows[0]) {
        throw app.httpErrors.notFound(
          `Progress for user "${input.userId}" and meeting "${input.meetingId}" not found`,
        );
      }

      return toMeetingProgress(rows[0]);
    },

    async getNextMeeting(userId: string): Promise<SimplerMeeting> {
      const { rows: meetingProgressRows } =
        await app.pg.query<MeetingProgressRow>(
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
          [userId],
        );
      if (meetingProgressRows.length <= 0 || !meetingProgressRows[0]) {
        throw app.httpErrors.notFound(
          `No upcoming meeting found for user "${userId}"`,
        );
      }

      const meetingId = meetingProgressRows[0]!.meeting_id;
      const { rows: meetingRows } = await app.pg.query<MeetingRow>(
        `
        SELECT
          m.id,
          p.id AS phase_id,
          p.name AS phase_name,
          p.subtitle AS phase_subtitle,
          m.title,
          m.subtitle,
          m.learn_type,
          m.kana_group_key,
          m.story_id,
          m.new_chars,
          m.exercise_set_id,
          m.status
        FROM
          meetings m
        JOIN
          phases p ON p.id = m.phase_id
        WHERE
          m.status = 'published'
          AND m.id = $1;
        `,
        [meetingId],
      );
      const meeting_ = meetingRows[0];
      if (!meeting_) {
        throw app.httpErrors.notFound(
          `There seems to be an error: Meeting "${meetingId}" not found for user "${userId}"`,
        );
      }
      if (meeting_.story_id === null) {
        throw app.httpErrors.internalServerError(
          `Published meeting "${meetingId}" has no story`,
        );
      }
      const simplerStory = await story.getSimplerStoryById({
        id: meeting_.story_id,
      });
      return toSimplerMeeting(meeting_, simplerStory);
    },
    async getMeetingByPhaseId(id: phaseId): Promise<SimplerMeeting[]> {
      const { rows: meetingRows } = await app.pg.query<MeetingRow>(
        `
        SELECT
          m.id,
          p.id AS phase_id,
          p.name AS phase_name,
          p.subtitle AS phase_subtitle,
          m.title,
          m.subtitle,
          m.learn_type,
          m.kana_group_key,
          m.story_id,
          m.new_chars,
          m.exercise_set_id,
          m.status
        FROM
          meetings m
        JOIN
          phases p ON p.id = m.phase_id
        WHERE
          m.status = 'published'
          AND m.phase_id = $1;
        `,
        [id],
      );

      return meetingRows.map((row) => toSimplerMeeting(row, null));
    },
  };
}

export type MeetingService = ReturnType<typeof createMeetingService>;
