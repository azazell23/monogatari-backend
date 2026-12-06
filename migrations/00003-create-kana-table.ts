import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kana (
      char           text PRIMARY KEY,
      group_key      text NOT NULL REFERENCES kana_groups(key),
      order_no       smallint NOT NULL,
      romaji         text NOT NULL,
      tip            text,
      example_word   text,
      example_gloss  text,
      UNIQUE (group_key, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kana;
  `);
}
