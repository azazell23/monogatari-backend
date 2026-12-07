import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE daily_activities (
      user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day               date NOT NULL,
      reviews_count     integer NOT NULL DEFAULT 0,
      fc_done           boolean NOT NULL DEFAULT false,
      meetings_started  text[] NOT NULL DEFAULT '{}',
      updated_at        timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, day)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS daily_activities;
  `);
}
