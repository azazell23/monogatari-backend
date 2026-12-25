import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanji_words (
      id      serial PRIMARY KEY,
      char    text NOT NULL REFERENCES kanji(char) ON DELETE CASCADE,
      word_id integer NOT NULL REFERENCES words(id) ON DELETE CASCADE,
      UNIQUE (char, word_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kanji_words;
  `);
}
