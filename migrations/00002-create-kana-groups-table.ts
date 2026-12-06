import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kana_groups (
      key       text PRIMARY KEY,                       -- hira_a, hira_ka, kata_a, ...
      script    text NOT NULL CHECK (script IN ('hiragana', 'katakana')),
      row_char  text NOT NULL
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kana_groups;
  `);
}
