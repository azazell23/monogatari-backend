import type { FastifyInstance } from "fastify";
import type { CharacterStatus, UserStats } from "./stats.schema.js";

/** Kartu dianggap dikuasai kalau stability-nya (hari) mencapai angka ini. */
export const MASTERED_STABILITY_DAYS = 21;

// Meeting selesai = ketiga step selesai; waktunya = step terakhir yang selesai.
const COMPLETED = `ump.learn_done_at IS NOT NULL AND ump.story_done_at IS NOT NULL AND ump.exercise_done_at IS NOT NULL`;
const COMPLETED_AT = `GREATEST(ump.learn_done_at, ump.story_done_at, ump.exercise_done_at)`;

type RatingKey = "1" | "2" | "3" | "4";

/**
 * Statistik profil. Semua batas hari memakai tanggal waktu server (timezone koneksi database),
 * minggu = Senin-Minggu.
 */
export function createStatsService(app: FastifyInstance) {
  return {
    async getUserStats(userId: string): Promise<UserStats> {
      const db = app.pg;

      const [week, meetings, vocab, reviewDays, cards, chars] =
        await Promise.all([
          db.query<{ from: string; to: string }>(
            `SELECT date_trunc('week', current_date)::date::text AS from,
                  (date_trunc('week', current_date) + interval '6 day')::date::text AS to`,
          ),

          db.query<{ n: number }>(
            `SELECT count(*)::int AS n FROM user_meeting_progress ump
           WHERE ump.user_id = $1 AND ${COMPLETED}
             AND ${COMPLETED_AT} >= date_trunc('week', current_date)
             AND ${COMPLETED_AT} <  date_trunc('week', current_date) + interval '7 day'`,
            [userId],
          ),

          // Kosakata yang sudah ditemui + kapan pertama kali (meeting pertama yang selesai).
          db.query<{ ids: number[]; new_this_week: number }>(
            `WITH seen AS (
             SELECT w.id, min(${COMPLETED_AT}) AS first_seen_at
             FROM user_meeting_progress ump
             JOIN meetings m      ON m.id = ump.meeting_id AND m.status = 'published'
             JOIN stories s       ON s.meeting_id = m.id
             JOIN scenes sc       ON sc.story_id = s.id
             JOIN story_lines sl  ON sl.scene_id = sc.id
             JOIN line_tokens lt  ON lt.line_id = sl.id
             JOIN words w         ON w.id = lt.word_id AND w.category = 'k'
             WHERE ump.user_id = $1 AND ${COMPLETED}
             GROUP BY w.id
           )
           SELECT COALESCE(array_agg(id ORDER BY id), '{}') AS ids,
                  count(*) FILTER (WHERE first_seen_at >= date_trunc('week', current_date))::int AS new_this_week
           FROM seen`,
            [userId],
          ),

          db.query<{ date: string; rating: number | null; n: number }>(
            `SELECT d::date::text AS date, rl.rating, count(rl.id)::int AS n
           FROM generate_series(date_trunc('week', current_date),
                                date_trunc('week', current_date) + interval '6 day',
                                interval '1 day') AS d
           LEFT JOIN review_logs rl
             ON rl.user_id = $1 AND rl.reviewed_at >= d AND rl.reviewed_at < d + interval '1 day'
           GROUP BY d, rl.rating
           ORDER BY d`,
            [userId],
          ),

          // Rating review terakhir tiap kartu; null = belum pernah direview.
          db.query<{ rating: number | null; n: number }>(
            `SELECT lr.rating, count(*)::int AS n
           FROM cards c
           LEFT JOIN LATERAL (
             SELECT rl.rating FROM review_logs rl
             WHERE rl.card_id = c.id
             ORDER BY rl.reviewed_at DESC
             LIMIT 1
           ) lr ON true
           WHERE c.user_id = $1
           GROUP BY lr.rating`,
            [userId],
          ),

          // Status per huruf dari kartu terlemahnya.
          db.query<{
            kind: "hiragana" | "katakana" | "kanji";
            char: string;
            mastered: boolean;
          }>(
            `SELECT COALESCE(kg.script, 'kanji') AS kind,
                  COALESCE(q.kana_char, q.kanji_char) AS char,
                  bool_and(c.state = 2 AND c.stability >= $2) AS mastered
           FROM cards c
           JOIN questions q ON q.id = c.question_id
           LEFT JOIN kana k ON k.char = q.kana_char
           LEFT JOIN kana_groups kg ON kg.key = k.group_key
           WHERE c.user_id = $1 AND (q.kana_char IS NOT NULL OR q.kanji_char IS NOT NULL)
           GROUP BY 1, 2
           ORDER BY 1, 2`,
            [userId, MASTERED_STABILITY_DAYS],
          ),
        ]);

      // Grafik: 7 hari, tiap hari semua rating terisi (0 kalau tidak ada).
      const days = new Map<string, Record<RatingKey, number>>();
      let total = 0;
      for (const r of reviewDays.rows) {
        const day = days.get(r.date) ?? { "1": 0, "2": 0, "3": 0, "4": 0 };
        if (r.rating !== null) {
          day[String(r.rating) as RatingKey] = r.n;
          total += r.n;
        }
        days.set(r.date, day);
      }

      const flashcards = { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 };
      for (const r of cards.rows) {
        flashcards[String(r.rating ?? 0) as keyof typeof flashcards] = r.n;
      }

      const characters: UserStats["characters"] = {
        hiragana: [],
        katakana: [],
        kanji: [],
      };
      for (const r of chars.rows) {
        const status: CharacterStatus = r.mastered ? "mastered" : "learning";
        characters[r.kind].push({ char: r.char, status });
      }

      return {
        weekly: {
          from: week.rows[0]!.from,
          to: week.rows[0]!.to,
          meetingsDone: meetings.rows[0]?.n ?? 0,
          newWords: vocab.rows[0]?.new_this_week ?? 0,
          reviews: {
            total,
            days: [...days].map(([date, counts]) => ({ date, ...counts })),
          },
        },
        flashcards,
        characters,
        vocabulary: { seenWordIds: vocab.rows[0]?.ids ?? [] },
      };
    },
  };
}

export type StatsService = ReturnType<typeof createStatsService>;
