import type { Client } from "pg";

export async function up(client: Client) {
  await client.query(`
    CREATE TABLE word_forms (
      id         bigserial PRIMARY KEY,
      word_id    integer NOT NULL REFERENCES words(id) ON DELETE CASCADE,
      form       text NOT NULL,        -- 食べます
      form_type  text NOT NULL,        -- polite_nonpast
      romaji     text,                 -- tabemasu
      note       text,
      order_no   smallint,
      UNIQUE (word_id, form_type)      -- satu baris per jenis bentuk; tulisan form boleh kembar
    );
    CREATE INDEX word_forms_form_idx ON word_forms (form); -- cari kata dari bentuk konjugasinya
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS word_forms;
  `);
}
