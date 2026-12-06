import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE scenes (
      id        serial PRIMARY KEY,
      story_id  text NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
      order_no  smallint NOT NULL,
      bg        text,
      caption   text,
      UNIQUE (story_id, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS scenes;
  `);
}
