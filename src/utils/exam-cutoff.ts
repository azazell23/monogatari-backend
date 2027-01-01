import type { PoolClient } from "pg";
import { ACTIVE_SUBSCRIPTION } from "./premium.js";

type Db = Pick<PoolClient, "query">;

const DAY_MS = 24 * 60 * 60_000;

/**
 * Tanggal ujian user ("YYYY-MM-DD") kalau batas H-1 berlaku untuknya: user Premium dan
 * exam_date terisi. null kalau tidak berlaku.
 */
export async function getExamCutoffDate(
  db: Db,
  userId: string,
): Promise<string | null> {
  const { rows } = await db.query<{ exam_date: string }>(
    `SELECT up.exam_date::text AS exam_date
     FROM user_profiles up
     WHERE up.user_id = $1 AND up.exam_date IS NOT NULL
       AND EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = up.user_id AND ${ACTIVE_SUBSCRIPTION})`,
    [userId],
  );
  return rows[0]?.exam_date ?? null;
}

/**
 * Batas H-1 ujian (fitur Premium): jadwal kartu tidak boleh melewati H-1 ujian.
 *
 * - examDate kosong                     → due tidak diubah
 * - "hari ini" sudah H-1 atau sesudahnya → due tidak diubah (jadwal FSRS biasa)
 * - due lewat H-1                        → due = now digeser sejumlah hari sampai H-1,
 *                                          jam-nya sama dengan jam saat ini (saat user mengerjakan)
 *
 * "Hari ini" dan H-1 memakai tanggal waktu server.
 * Contoh: ujian 23 Des, review 21 Des 20:00, FSRS menjadwalkan 5 Jan → due jadi 22 Des 20:00.
 */
export function applyExamCutoff(
  due: Date,
  now: Date,
  examDate: string | null,
): Date {
  if (!examDate) return due;
  const [y, m, d] = examDate.split("-").map(Number) as [number, number, number];
  const cutoffDay = new Date(y, m - 1, d - 1); // tengah malam H-1 (waktu server)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = Math.round((cutoffDay.getTime() - today.getTime()) / DAY_MS);
  if (daysLeft <= 0) return due;

  const capped = new Date(now);
  capped.setDate(capped.getDate() + daysLeft); // jam tetap sama dengan now
  return due.getTime() > capped.getTime() ? capped : due;
}
