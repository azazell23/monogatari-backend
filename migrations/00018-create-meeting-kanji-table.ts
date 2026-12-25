import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE meeting_kanji (
      meeting_id  text NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
      kanji_char  text NOT NULL REFERENCES kanji(char),
      order_no    smallint NOT NULL,
      PRIMARY KEY (meeting_id, kanji_char),
      UNIQUE      (kanji_char)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS meeting_kanji;
  `);
}
