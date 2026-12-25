import type { Client } from "pg";

// Salinan JMdict (+ tabel konjugasi jkindrix) yang dibaca backend waktu admin
// menyimpan cerita. Diisi ulang lewat `npm run jmdict:load` minimal sebulan
// sekali (syarat lisensi EDRDG). words.jmdict_id sengaja bukan FK ke sini,
// supaya tabel ini bisa dikosongkan dan diisi ulang tanpa menyentuh words.
export async function up(client: Client) {
  await client.query(`
    CREATE TABLE jmdict_entries (
      id           integer PRIMARY KEY,         -- id entri JMdict
      kanji        text[] NOT NULL,             -- semua tulisan kanji
      kana         text[] NOT NULL,             -- semua bacaan kana
      common       boolean NOT NULL,            -- ada tulisan/bacaan yang umum
      sense        jsonb NOT NULL,              -- daftar arti (format jmdict-simplified)
      conjugation  jsonb                        -- entri conjugations.json jkindrix, kalau ada
    );
    CREATE INDEX jmdict_entries_kanji_idx ON jmdict_entries USING gin (kanji);
    CREATE INDEX jmdict_entries_kana_idx ON jmdict_entries USING gin (kana);
  `);
}

export async function down(client: Client) {
  await client.query(`DROP TABLE IF EXISTS jmdict_entries;`);
}
