import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE questions (
      id           serial PRIMARY KEY,
      set_id       text NOT NULL REFERENCES question_sets(id) ON DELETE CASCADE,
      section_id   integer REFERENCES exam_sections(id),
      order_no     smallint NOT NULL,
      -- Simulasi: soal dengan group_no sama memakai satu bacaan/audio, disimpan di prompt soal
      -- pertama grup itu. null = soal berdiri sendiri.
      group_no     smallint,
      type         text NOT NULL CHECK (type IN ('choice', 'listen', 'order', 'match')),
      label        text,
      prompt       jsonb,
      options      jsonb,
      answer       jsonb NOT NULL,
      explanation  text,
      hint         text,
      -- Soal karakter hasil generate (set ex_<meeting>_c) menunjuk ke huruf yang ditanya.
      -- Soal buatan admin (ex_<meeting>_as, simulasi) dibiarkan kosong.
      kana_char    text REFERENCES kana(char) ON DELETE CASCADE,
      kanji_char   text REFERENCES kanji(char) ON DELETE CASCADE,
      CHECK (num_nonnulls(kana_char, kanji_char) <= 1),
      UNIQUE (set_id, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS questions;
  `);
}
