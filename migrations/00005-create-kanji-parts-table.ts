import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanji_parts (
      kanji_char  text NOT NULL REFERENCES kanji(char) ON DELETE CASCADE,
      order_no    smallint NOT NULL,
      part        text NOT NULL,
      note        text,
      PRIMARY KEY (kanji_char, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kanji_parts;
  `);
}
