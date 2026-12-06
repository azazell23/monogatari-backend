import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE question_sets (
      id              text PRIMARY KEY,                 -- ex_m1, t1, sim_jft_1
      kind            text NOT NULL CHECK (kind IN ('latihan', 'minitest', 'simulasi')),
      exam            text CHECK (exam IN ('JFT-Basic', 'JLPT N4')),
      title           text,
      time_limit_sec  integer,
      is_premium      boolean NOT NULL DEFAULT false
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS question_sets;
  `);
}
