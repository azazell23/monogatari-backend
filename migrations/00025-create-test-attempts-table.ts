import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE test_attempts (
      id              bigserial PRIMARY KEY,
      user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      set_id          text NOT NULL REFERENCES question_sets(id),
      client_id       uuid NOT NULL UNIQUE,
      started_at      timestamptz,
      finished_at     timestamptz,
      raw_score       integer,
      total           integer,
      scaled_score    integer,
      level_result    text,
      section_scores  jsonb
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS test_attempts;
  `);
}
