import type { Client } from "pg";

// Empat bagian JFT-Basic, urut sesuai tes asli.
// max_score / pass_mark dibiarkan null: JFT-Basic hanya punya skor total (10–250), tidak ada skor per bagian.
export async function up(client: Client) {
  await client.query(`
    INSERT INTO exam_sections (exam, order_no, name) VALUES
      ('JFT-Basic', 1, 'Huruf & Kosakata'),
      ('JFT-Basic', 2, 'Percakapan & Ungkapan'),
      ('JFT-Basic', 3, 'Pendengaran'),
      ('JFT-Basic', 4, 'Membaca')
    ON CONFLICT (exam, order_no) DO NOTHING;
  `);
}

export async function down(client: Client) {}
