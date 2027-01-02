import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE review_logs (
      id              bigserial PRIMARY KEY,
      user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id         bigint NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      client_id       uuid NOT NULL UNIQUE,
      rating          smallint NOT NULL CHECK (rating BETWEEN 1 AND 4),  -- 1 Lupa, 2 Sulit, 3 Bisa, 4 Mudah
      state_before    smallint CHECK (state_before BETWEEN 0 AND 3),
      elapsed_days    integer,
      scheduled_days  integer,
      -- input dari client; rating di atas dihitung backend dari tiga kolom ini
      correct         boolean NOT NULL,
      help_used       boolean NOT NULL DEFAULT false,
      duration_ms     integer NOT NULL CHECK (duration_ms >= 0),
      reviewed_at     timestamptz NOT NULL
    );
    -- hampir semua hitungan (jatah kartu baru, statistik) menyaring per user dan waktu
    CREATE INDEX review_logs_user_reviewed_idx ON review_logs (user_id, reviewed_at);
    -- rating terakhir per kartu (statistik kondisi kartu)
    CREATE INDEX review_logs_card_reviewed_idx ON review_logs (card_id, reviewed_at DESC);
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS review_logs;
  `);
}
