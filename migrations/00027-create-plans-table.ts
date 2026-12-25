import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE plans (
      code           text PRIMARY KEY,                  
      name           text NOT NULL,
      price          integer NOT NULL,                  -- Rupiah
      extra_ticket   integer NOT NULL DEFAULT 0,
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
