import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanji_examples (
      kanji_char  text NOT NULL REFERENCES kanji(char) ON DELETE CASCADE,
      order_no    smallint NOT NULL,
      word        text NOT NULL,
      reading     text NOT NULL,
      romaji      text NOT NULL,
      meaning     text NOT NULL,
      PRIMARY KEY (kanji_char, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kanji_examples;
  `);
}
