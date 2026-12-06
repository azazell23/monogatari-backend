import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE word_forms (
      word_id  text NOT NULL REFERENCES words(id) ON DELETE CASCADE,
      form     text NOT NULL,
      PRIMARY KEY (word_id, form)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS word_forms;
  `);
}
