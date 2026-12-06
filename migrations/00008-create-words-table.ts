import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE words (
      id          text PRIMARY KEY,                     -- ohayou, watashi, ...
      text        text NOT NULL,
      reading     text,
      romaji      text,
      category    char(1) NOT NULL CHECK (category IN ('k', 'g')),  -- k = kotoba, g = bunpo
      meaning     text NOT NULL,
      usage_note  text,
      extra_note  text,
      pos         text,
      level       text,
      jmdict_id   integer
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS words;
  `);
}
