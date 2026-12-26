import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE user_meeting_progress (
      user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      meeting_id        text NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
      started_on        date DEFAULT now(),
      learn_done_at     timestamptz,
      story_done_at     timestamptz,
      exercise_done_at  timestamptz,
      updated_at        timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, meeting_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS user_meeting_progress;
  `);
}
