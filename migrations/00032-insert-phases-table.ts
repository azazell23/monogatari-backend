import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    INSERT INTO phases (id, level) VALUES
      (1, 'Hiragana'),
      (2, 'Katakana'),
      (3, 'Kanji')
  `);
}

export async function down(client: Client) {}
