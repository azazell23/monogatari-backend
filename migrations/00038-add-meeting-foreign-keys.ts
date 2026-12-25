import type { Client } from "pg";

// stories dan question_sets dibuat sebelum meetings (00010, 00015 < 00017),
// jadi FK ke meetings tidak bisa ditulis di CREATE TABLE-nya. Ditambahkan di sini.
// Menghapus meeting ikut menghapus story (beserta scene, baris, token) dan question set-nya.
export async function up(client: Client) {
  await client.query(`
    ALTER TABLE stories
      ADD CONSTRAINT stories_meeting_id_fkey
      FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE;
    ALTER TABLE question_sets
      ADD CONSTRAINT question_sets_meeting_id_fkey
      FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE;
  `);
}

export async function down(client: Client) {
  await client.query(`
    ALTER TABLE question_sets DROP CONSTRAINT IF EXISTS question_sets_meeting_id_fkey;
    ALTER TABLE stories DROP CONSTRAINT IF EXISTS stories_meeting_id_fkey;
  `);
}
