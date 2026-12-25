import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE cards (
      id                 bigserial PRIMARY KEY,
      user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      word_id            integer REFERENCES words(id),
      kana_char          text REFERENCES kana(char),
      kanji_char         text REFERENCES kanji(char),
      question_id        integer REFERENCES questions(id),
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
      CHECK (num_nonnulls(word_id, kana_char, kanji_char, question_id) = 1),
      UNIQUE (user_id, word_id),
      UNIQUE (user_id, kana_char),
      UNIQUE (user_id, kanji_char),
      UNIQUE (user_id, question_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS cards;
  `);
}
