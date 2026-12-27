import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE attempt_answers (
      id           bigserial PRIMARY KEY,
      attempt_id   bigint NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
      question_id  integer NOT NULL REFERENCES questions(id),
      -- Semua baris dibuat saat tes dimulai; terisi saat user menjawab.
      chosen       jsonb,                                -- { "index": n }, index asli opsi
      is_correct   boolean,                              -- dinilai backend, null = belum dijawab
      time_ms      integer CHECK (time_ms >= 0),         -- opsional, dari client
      answered_at  timestamptz,
      UNIQUE (attempt_id, question_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS attempt_answers;
  `);
}
