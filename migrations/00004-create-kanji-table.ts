import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanji (
        char                 text PRIMARY KEY,
        meaning              text,
        meaning_source       text,
        story                text,
        reading_on_yomi      text,
        reading_kun_yomi     text,
        note                 text
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kanji;
  `);
}
