import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE questions (
      id           serial PRIMARY KEY,
      set_id       text NOT NULL REFERENCES question_sets(id) ON DELETE CASCADE,
      section_id   integer REFERENCES exam_sections(id),
      order_no     smallint NOT NULL,
      type         text NOT NULL CHECK (type IN ('choice', 'listen', 'order', 'match')),
      label        text,
      prompt       jsonb,
      options      jsonb,
      answer       jsonb NOT NULL,
      explanation  text,
      hint         text,
      word_id      integer REFERENCES words(id),
      UNIQUE (set_id, order_no)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS questions;
  `);
}
