import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE story_lines (
      id           serial PRIMARY KEY,
      scene_id     integer NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
      order_no     smallint NOT NULL,
      speaker      text NOT NULL,
      translation  text,
      UNIQUE (scene_id, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS story_lines;
  `);
}
