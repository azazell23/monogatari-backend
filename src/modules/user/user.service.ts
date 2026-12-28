import type { FastifyInstance } from "fastify";
import type {
  Profile,
  SetProfileBody,
  UserProfile,
} from "./user.schema.js";

type UserProfileRow = {
  user_id: string;
  exam_date: Date | null;
  study_time: "pagi" | "siang" | "sore" | "malam" | null;
  heard_from: string[] | null;
  lpk_source: string | null;
  onboarded_at: Date | null;
  intro_seen: boolean;
  tutorial_seen: boolean;
  updated_at: Date | null;
};

// Date → "YYYY-MM-DD" memakai tanggal lokal (bukan toISOString, lihat catatan)
function toDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toProfile(row: UserProfileRow): Profile {
  return {
    examDate: row.exam_date ? toDateOnly(row.exam_date) : null,
    studyTime: row.study_time,
    heardFrom: row.heard_from,
    lpkSource: row.lpk_source,
    onboardedAt: row.onboarded_at ? row.onboarded_at.toISOString() : null,
    introSeen: row.intro_seen,
    tutorialSeen: row.tutorial_seen,
    updatedAt: row.updated_at ? row.updated_at.toISOString() : null,
  };
}

export function createUserService(app: FastifyInstance) {
  return {
    async getProfile(userId: string): Promise<Profile> {
      const { rows } = await app.pg.query<UserProfileRow>(
        `SELECT user_id, exam_date, study_time, heard_from, lpk_source,
                onboarded_at, intro_seen, tutorial_seen, updated_at
         FROM user_profiles
         WHERE user_id = $1`,
        [userId],
      );
      const row = rows[0];
      if (!row) {
        return {
          examDate: null,
          studyTime: null,
          heardFrom: null,
          lpkSource: null,
          onboardedAt: null,
          introSeen: false,
          tutorialSeen: false,
          updatedAt: null,
        };
      }
      return toProfile(row);
    },

    async setProfile(
      userId: string,
      input: SetProfileBody,
    ): Promise<UserProfile> {
      const { rows } = await app.pg.query<UserProfileRow>(
        `
        INSERT INTO user_profiles (
          user_id, exam_date, study_time, heard_from, lpk_source,
          onboarded_at, intro_seen, tutorial_seen
        )
        VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, false), COALESCE($8, false))
        ON CONFLICT (user_id) DO UPDATE SET
          exam_date    = CASE WHEN $9 THEN EXCLUDED.exam_date ELSE user_profiles.exam_date END,
          study_time   = CASE WHEN $10 THEN EXCLUDED.study_time ELSE user_profiles.study_time END,
          heard_from   = CASE WHEN $11 THEN EXCLUDED.heard_from ELSE user_profiles.heard_from END,
          lpk_source   = CASE WHEN $12 THEN EXCLUDED.lpk_source ELSE user_profiles.lpk_source END,
          onboarded_at = CASE WHEN $13 THEN EXCLUDED.onboarded_at ELSE user_profiles.onboarded_at END,
          intro_seen   = CASE WHEN $14 THEN EXCLUDED.intro_seen ELSE user_profiles.intro_seen END,
          tutorial_seen = CASE WHEN $15 THEN EXCLUDED.tutorial_seen ELSE user_profiles.tutorial_seen END,
          updated_at   = now()
        RETURNING user_id, exam_date, study_time, heard_from, lpk_source,
                  onboarded_at, intro_seen, tutorial_seen, updated_at
        `,
        [
          userId,
          input.examDate ?? null,
          input.studyTime ?? null,
          input.heardFrom ?? null,
          input.lpkSource ?? null,
          input.onboardedAt ?? null,
          input.introSeen ?? null,
          input.tutorialSeen ?? null,
          input.examDate !== undefined,
          input.studyTime !== undefined,
          input.heardFrom !== undefined,
          input.lpkSource !== undefined,
          input.onboardedAt !== undefined,
          input.introSeen !== undefined,
          input.tutorialSeen !== undefined,
        ],
      );
      const row = rows[0];
      if (!row) {
        throw new Error("INSERT user_profiles tidak mengembalikan row");
      }

      return { userId: row.user_id, ...toProfile(row) };
    },
  };
}

export type UserService = ReturnType<typeof createUserService>;
