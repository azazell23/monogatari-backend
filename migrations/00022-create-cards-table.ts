import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE cards (
      id                 bigserial PRIMARY KEY,
      user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      -- Kartu = soal yang diulang. Huruf/kanji yang ditanya ada di questions.kana_char / kanji_char.
      question_id        integer NOT NULL REFERENCES questions(id),
      added_at           timestamptz NOT NULL DEFAULT now(),
      -- kolom FSRS (sama dengan objek Card di ts-fsrs)
      due                timestamptz NOT NULL,
      stability          real NOT NULL DEFAULT 0,
      difficulty         real NOT NULL DEFAULT 0,
      elapsed_days       integer NOT NULL DEFAULT 0,
      scheduled_days     integer NOT NULL DEFAULT 0,
      learning_steps     integer NOT NULL DEFAULT 0,
      reps               integer NOT NULL DEFAULT 0,
      lapses             integer NOT NULL DEFAULT 0,
      state              smallint NOT NULL DEFAULT 0 CHECK (state BETWEEN 0 AND 3),
      last_review        timestamptz,
      updated_at         timestamptz NOT NULL DEFAULT now(),
      UNIQUE (user_id, question_id)
    );
    CREATE INDEX cards_user_due_idx ON cards (user_id, due);
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS cards;
  `);
}
