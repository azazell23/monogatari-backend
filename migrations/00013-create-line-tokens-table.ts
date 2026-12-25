import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE line_tokens (
      id        serial PRIMARY KEY,
      line_id   integer NOT NULL REFERENCES story_lines(id) ON DELETE CASCADE,
      order_no  smallint NOT NULL,
      surface   text NOT NULL,
      furigana  text,
      romaji    text,
      word_id   integer REFERENCES words(id),
      UNIQUE (line_id, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS line_tokens;
  `);
}
