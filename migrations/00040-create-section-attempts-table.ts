import type { Client } from "pg";

// Status per bagian dalam satu tes simulasi. Semua baris dibuat saat tes dimulai.
//   started_at null              → menunggu
//   started_at ada, locked_at null → aktif
//   locked_at ada                → terkunci (tidak bisa kembali)
export async function up(client: Client) {
  await client.query(`
    CREATE TABLE section_attempts (
      id          bigserial PRIMARY KEY,
      attempt_id  bigint NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
      section_id  integer NOT NULL REFERENCES exam_sections(id),
      started_at  timestamptz,
      locked_at   timestamptz,
      correct     integer,          -- diisi saat bagian dikunci
      total       integer,
      UNIQUE (attempt_id, section_id),
      CHECK (locked_at IS NULL OR started_at IS NOT NULL)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`
    DROP TABLE IF EXISTS section_attempts;
  `);
}
