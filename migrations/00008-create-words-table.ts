import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE words (
      id                  serial PRIMARY KEY,
      text                text NOT NULL,
      romaji              text NOT NULL,
      furigana            text,
      category            char(1) NOT NULL CHECK (category IN ('k', 'g')),  -- k = kotoba, g = bunpo
      meaning             text,
      meaning_source      text,
      usage_note          text,
      extra_note          text,
      pos                 text,
      jmdict_id           integer
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS words;
  `);
}
