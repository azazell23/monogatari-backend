import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE meetings (
      id               text PRIMARY KEY,                -- m1, m2, ... / c1, c2
      order_no         smallint NOT NULL UNIQUE,
      phase_id         smallint NOT NULL REFERENCES phases(id),
      title            text NOT NULL,
      subtitle         text,
      learn_type       text CHECK (learn_type IN ('kana', 'kanji')),
      kana_group_key   text REFERENCES kana_groups(key),
      story_id         text REFERENCES stories(id),
      new_chars        text,
      exercise_set_id  text REFERENCES question_sets(id),
      test_set_id      text REFERENCES question_sets(id),
      status           text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'coming', 'published'))
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS meetings;
  `);
}
