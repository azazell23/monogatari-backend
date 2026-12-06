import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE exam_sections (
      id         serial PRIMARY KEY,
      exam       text NOT NULL CHECK (exam IN ('JFT-Basic', 'JLPT N4')),
      order_no   smallint NOT NULL,
      name       text NOT NULL,
      max_score  integer,
      pass_mark  integer,
      UNIQUE (exam, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS exam_sections;
  `);
}
