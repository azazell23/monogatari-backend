import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE user_profiles (
      user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      exam_date      date,
      study_time     text,
      heard_from     text[],
      lpk_source     text,
      onboarded_at   timestamptz,
      intro_seen     boolean NOT NULL DEFAULT false,
      tutorial_seen  boolean NOT NULL DEFAULT false,
      updated_at     timestamptz NOT NULL DEFAULT now(),
      CHECK (study_time IN ('pagi', 'siang', 'sore', 'malam'))
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS user_profiles;
  `);
}
