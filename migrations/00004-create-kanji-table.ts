import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanji (
        char                 text PRIMARY KEY,
        meaning              text NOT NULL,
        story                text,
        example_sentence     jsonb,                       -- token: [{t,f,r}, ...]
        example_translation  text,
        level                text
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS kanji;
  `);
}
