import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE cards (
      id                 bigserial PRIMARY KEY,
      user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_key           text NOT NULL,                 -- word:ohayou, kana:か, kanji:日, custom:...
      kind               text NOT NULL CHECK (kind IN ('word', 'kana', 'kanji', 'custom')),
      word_id            text REFERENCES words(id),
      kana_char          text REFERENCES kana(char),
      kanji_char         text REFERENCES kanji(char),
      front              text,
      back               text,
      source             text CHECK (source IN ('meeting', 'sim_wrong', 'custom')),
      source_meeting_id  text REFERENCES meetings(id),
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
      deleted_at         timestamptz,
      UNIQUE (user_id, card_key),
      -- hanya kolom isi yang sesuai kind yang boleh terisi
      CHECK (
        (kind = 'word'   AND word_id IS NOT NULL AND kana_char IS NULL AND kanji_char IS NULL) OR
        (kind = 'kana'   AND kana_char IS NOT NULL AND word_id IS NULL AND kanji_char IS NULL) OR
        (kind = 'kanji'  AND kanji_char IS NOT NULL AND word_id IS NULL AND kana_char IS NULL) OR
        (kind = 'custom' AND front IS NOT NULL AND back IS NOT NULL
                        AND word_id IS NULL AND kana_char IS NULL AND kanji_char IS NULL)
      )
        );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS cards;
  `);
}
