import type { FastifyInstance } from "fastify";
import type {
  DayCode,
  Exam,
  SetProfileBody,
  UserProfile,
} from "./user.schema.js";

type UserProfileRow = {
  user_id: string;
  exam: Exam | null;
  exam_date: Date | null;
  study_days: DayCode[] | null;
  remind_at: string | null;
  heard_from: string[] | null;
  help_stage: number | null;
  onboarded_at: Date | null;
  intro_seen: boolean;
  tutorial_seen: boolean;
  sim_free_used: boolean;
  updated_at: Date;
};

// Date → "YYYY-MM-DD" memakai tanggal lokal (bukan toISOString, lihat catatan)
function toDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toUserProfile(row: UserProfileRow): UserProfile {
  return {
    userId: row.user_id,
    exam: row.exam,
    examDate: row.exam_date ? toDateOnly(row.exam_date) : null,
    studyDays: row.study_days,
    remindAt: row.remind_at ? row.remind_at.slice(0, 5) : null,
    heardFrom: row.heard_from,
    helpStage: row.help_stage,
    onboardedAt: row.onboarded_at ? row.onboarded_at.toISOString() : null,
    introSeen: row.intro_seen,
    tutorialSeen: row.tutorial_seen,
    simFreeUsed: row.sim_free_used,
    updatedAt: row.updated_at.toISOString(),
  };
}

export function createUserService(app: FastifyInstance) {
  return {
    async setProfile(
      userId: string,
      input: SetProfileBody,
    ): Promise<UserProfile> {
      const { rows } = await app.pg.query<UserProfileRow>(
        `
        INSERT INTO user_profiles (user_id, exam, exam_date, study_days, remind_at, heard_from, help_stage)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id) DO UPDATE SET
          exam        = COALESCE(EXCLUDED.exam,        user_profiles.exam),
          exam_date   = COALESCE(EXCLUDED.exam_date,   user_profiles.exam_date),
          study_days  = COALESCE(EXCLUDED.study_days,  user_profiles.study_days),
          remind_at   = COALESCE(EXCLUDED.remind_at,   user_profiles.remind_at),
          heard_from  = COALESCE(EXCLUDED.heard_from,  user_profiles.heard_from),
          help_stage  = COALESCE(EXCLUDED.help_stage,  user_profiles.help_stage),
          updated_at  = now()
        RETURNING *
        `,
        [
          userId,
          input.exam,
          input.examDate,
          input.studyDays,
          input.remindAt,
          input.heardFrom,
          input.helpStage,
        ],
      );
      const row = rows[0];
      if (!row) {
        throw new Error("INSERT user_profiles tidak mengembalikan row");
      }

      return toUserProfile(row);
    },
  };
}

export type UserService = ReturnType<typeof createUserService>;
