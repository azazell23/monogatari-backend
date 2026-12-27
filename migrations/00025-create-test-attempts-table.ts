import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE test_attempts (
      id            bigserial PRIMARY KEY,
      user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      set_id        text NOT NULL REFERENCES question_sets(id),
      client_id     uuid NOT NULL UNIQUE,                 -- anti-dobel saat mulai tes
      paid_with     text NOT NULL CHECK (paid_with IN ('premium', 'ticket')),
      started_at    timestamptz NOT NULL DEFAULT now(),
      deadline      timestamptz NOT NULL,                 -- started_at + time_limit_sec, jam server
      finished_at   timestamptz,
      raw_score     integer,                              -- jumlah jawaban benar
      total         integer,                              -- jumlah soal saat tes dinilai
      scaled_score  integer,                              -- perkiraan skor 10-250
      cards_created integer NOT NULL DEFAULT 0,             -- kartu dari soal salah (Premium)
      CHECK (deadline > started_at)
    );
    -- Hanya satu tes berjalan per user (juga mencegah balapan dua request mulai tes).
    CREATE UNIQUE INDEX test_attempts_one_active_per_user
      ON test_attempts (user_id) WHERE finished_at IS NULL;
    -- Batas satu simulasi per hari dihitung per user dan waktu mulai.
    CREATE INDEX test_attempts_user_started_idx ON test_attempts (user_id, started_at);
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS test_attempts;
  `);
}
