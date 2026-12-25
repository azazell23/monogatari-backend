import type { Client } from 'pg'

export async function up (client: Client) {
  await client.query(`
    CREATE TABLE sentences (
      id        serial PRIMARY KEY,
      word_id   integer NOT NULL REFERENCES words(id) ON DELETE CASCADE,
      sentence  text NOT NULL,
      romaji    text,
      meaning   text,
      UNIQUE (word_id, sentence)
    );
  `)
}

export async function down (client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS sentences;
  `)
}
