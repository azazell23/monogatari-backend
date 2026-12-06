import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE phases (
        id        smallint PRIMARY KEY,
        name      text NOT NULL,
        subtitle  text
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS phases;
  `);
}
