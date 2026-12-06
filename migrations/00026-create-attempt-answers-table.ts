import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE attempt_answers (
      attempt_id     bigint NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
      question_id    integer NOT NULL REFERENCES questions(id),
      chosen         jsonb,
      is_correct     boolean NOT NULL,
      time_ms        integer,
      added_to_card  boolean NOT NULL DEFAULT false,
      PRIMARY KEY (attempt_id, question_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS attempt_answers;
  `);
}
