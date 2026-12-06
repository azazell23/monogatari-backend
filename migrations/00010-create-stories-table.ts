import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE stories (
      id       text PRIMARY KEY,                        -- s1, s2, ...
      title    text NOT NULL,
      tag      text CHECK (tag IN ('harian', 'kerja')),
      series   text,
      part_no  smallint,
      tip      text,
      image    text
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS stories;
  `);
}
