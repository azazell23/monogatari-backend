import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE payments (
      id                bigserial PRIMARY KEY,
      user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_code         text NOT NULL REFERENCES plans(code),
      subscription_id   bigint REFERENCES subscriptions(id),
      gateway_order_id  text NOT NULL UNIQUE,
      amount            integer NOT NULL,
      method            text,
      status            text NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'expired')),
      created_at        timestamptz NOT NULL DEFAULT now(),
      paid_at           timestamptz,
      raw_callback      jsonb
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS payments;
  `);
}
