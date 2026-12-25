import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    INSERT INTO phases (id, level) VALUES
      (1, 'Hiragana'),
      (2, 'Katakana'),
      (3, 'a1'),
      (4, 'a2')
  `);
}

export async function down(client: Client) {
  await client.query(`
    DELETE FROM phases WHERE id IN (1, 2, 3, 4);
  `);
}
