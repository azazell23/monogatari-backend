import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE stories (
      id          text PRIMARY KEY,   
      meeting_id  text NOT NULL,   
      title       text NOT NULL,
      series      text,
      part_no     smallint,
      image       text,
      UNIQUE      (meeting_id)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS stories;
  `);
}
