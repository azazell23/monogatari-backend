import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    INSERT INTO plans (code, name, price, duration_days, extra_ticket) VALUES
      ('prem-1', '1 bulan',   45000,  30, 1),
      ('prem-2', '3 bulan',   89000,  90, 3),
      ('prem-3', '6 bulan',  159000, 180, 6),
      ('trial', 'Trial', 0, 7, 1)
    ON CONFLICT (code) DO NOTHING;
  `);
}

export async function down(client: Client) {
  await client.query(`
    DELETE FROM plans WHERE code IN ('prem-1', 'prem-2', 'prem-3', 'trial');
  `);
}
