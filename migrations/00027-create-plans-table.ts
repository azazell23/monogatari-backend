import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE plans (
      code           text PRIMARY KEY,                  -- exam_3m, monthly
      name           text NOT NULL,
      price          integer NOT NULL,                  -- Rupiah
      duration_days  integer NOT NULL,
      is_active      boolean NOT NULL DEFAULT true
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS plans;
  `);
}
