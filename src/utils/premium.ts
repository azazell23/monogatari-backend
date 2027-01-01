import type { PoolClient } from "pg";

type Db = Pick<PoolClient, "query">;

/** Kondisi SQL langganan Premium yang sedang aktif (alias tabel: s). Satu-satunya definisi "Premium". */
export const ACTIVE_SUBSCRIPTION = `s.status = 'active' AND s.start_at <= now() AND s.end_at > now()`;

/** true kalau user punya langganan aktif (termasuk trial). */
export async function isPremium(db: Db, userId: string): Promise<boolean> {
  const { rows } = await db.query(
    `SELECT 1 FROM subscriptions s WHERE s.user_id = $1 AND ${ACTIVE_SUBSCRIPTION} LIMIT 1`,
    [userId],
  );
  return rows.length > 0;
}
