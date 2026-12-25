import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE question_sets (
      id              text PRIMARY KEY,
      meeting_id      text NOT NULL,              
      kind            text NOT NULL CHECK (kind IN ('latihan', 'minitest', 'simulasi')),
      title           text,
      time_limit_sec  integer DEFAULT -1
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS question_sets;
  `);
}
