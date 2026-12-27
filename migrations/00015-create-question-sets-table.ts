import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE question_sets (
      id              text PRIMARY KEY,
      -- latihan: milik satu meeting, status ikut meeting.
      -- simulasi: berdiri sendiri, punya status draft/published sendiri.
      meeting_id      text,
      kind            text NOT NULL CHECK (kind IN ('latihan', 'simulasi')),
      title           text,
      time_limit_sec  integer DEFAULT -1,
      status          text CHECK (status IN ('draft', 'published')),
      CHECK (
        (kind = 'latihan'  AND meeting_id IS NOT NULL AND status IS NULL) OR
        (kind = 'simulasi' AND meeting_id IS NULL     AND status IS NOT NULL)
      )
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS question_sets;
  `);
}
