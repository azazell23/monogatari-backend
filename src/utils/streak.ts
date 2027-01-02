import type { PoolClient } from "pg";

type Db = Pick<PoolClient, "query">;

/**
 * Hari berturut-turut user menyelesaikan meeting (ketiga step selesai), pakai tanggal waktu server.
 * Streak masih berjalan kalau meeting terakhir selesai hari ini atau kemarin; selain itu 0.
 *
 * Teknik "gaps and islands": tanggal yang berurutan menghasilkan (tanggal - nomor urut) yang sama.
 */
export async function getMeetingStreak(
  db: Db,
  userId: string,
): Promise<number> {
  const { rows } = await db.query<{ n: number }>(
    `WITH days AS (
       SELECT DISTINCT GREATEST(ump.learn_done_at, ump.story_done_at, ump.exercise_done_at)::date AS d
       FROM user_meeting_progress ump
       WHERE ump.user_id = $1
         AND ump.learn_done_at IS NOT NULL
         AND ump.story_done_at IS NOT NULL
         AND ump.exercise_done_at IS NOT NULL
     ),
     runs AS (
       SELECT d, d - (row_number() OVER (ORDER BY d))::int AS grp FROM days
     )
     SELECT count(*)::int AS n FROM runs
     WHERE grp = (
       SELECT grp FROM runs WHERE d >= current_date - 1 ORDER BY d DESC LIMIT 1
     )`,
    [userId],
  );
  return rows[0]?.n ?? 0;
}
