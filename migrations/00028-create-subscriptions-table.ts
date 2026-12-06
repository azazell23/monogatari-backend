import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE subscriptions (
      id         bigserial PRIMARY KEY,
      user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_code  text NOT NULL REFERENCES plans(code),
      status     text NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
      start_at   timestamptz NOT NULL,
      end_at     timestamptz NOT NULL
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS subscriptions;
  `);
}
