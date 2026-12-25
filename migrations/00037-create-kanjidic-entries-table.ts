import type { Client } from "pg";

// Salinan KANJIDIC2 yang dibaca backend waktu admin menambah kanji baru.
// Diisi ulang lewat `npm run kanjidic:load` minimal sebulan sekali (syarat lisensi EDRDG).
// kanji.char sengaja bukan FK ke sini, supaya tabel ini bisa dikosongkan dan diisi ulang.
export async function up(client: Client) {
  await client.query(`
    CREATE TABLE kanjidic_entries (
      char          text PRIMARY KEY,
      meanings      text[] NOT NULL,   -- arti bahasa Inggris
      on_yomi       text[] NOT NULL,   -- katakana: ショク
      kun_yomi      text[] NOT NULL,   -- format asli KANJIDIC2: た.べる, く.う
      stroke_count  smallint,
      grade         smallint,
      frequency     smallint           -- peringkat kemunculan di koran (1 = paling sering)
    );
  `);
}

export async function down(client: Client) {
  await client.query(`DROP TABLE IF EXISTS kanjidic_entries;`);
}
