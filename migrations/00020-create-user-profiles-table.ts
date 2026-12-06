import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE user_profiles (
      user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      exam           text CHECK (exam IN ('JFT-Basic', 'JLPT N4')),
      exam_date      date,
      study_days     text[],
      remind_at      time,
      heard_from     text[],
      help_stage     smallint CHECK (help_stage BETWEEN 0 AND 2),  -- 0 = Tahap 1, 1 = Tahap 2, 2 = Tahap 3; NULL = otomatis
      onboarded_at   timestamptz,
      intro_seen     boolean NOT NULL DEFAULT false,
      tutorial_seen  boolean NOT NULL DEFAULT false,
      sim_free_used  boolean NOT NULL DEFAULT false,
      updated_at     timestamptz NOT NULL DEFAULT now()
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS user_profiles;
  `);
}
