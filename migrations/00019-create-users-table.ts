import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE users (
      id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      role           text NOT NULL DEFAULT 'user',
      name           text NOT NULL,
      email          text NOT NULL UNIQUE,
      password_hash  text NOT NULL,
      tickets        int NOT NULL DEFAULT 0,
      trial_taken    boolean NOT NULL DEFAULT false,
      created_at     timestamptz NOT NULL DEFAULT now(),
      last_login_at  timestamptz
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS users;
  `);
}
