import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE content_releases (
      version      integer PRIMARY KEY,
      released_at  timestamptz NOT NULL DEFAULT now(),
      note         text
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS content_releases;
  `);
}
