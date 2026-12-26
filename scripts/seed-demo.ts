// Mengisi data demo (3 meeting: hiragana, katakana, kanji) dari db/seed-demo.sql.
//
//   npm run seed:demo
//
// Jalankan setelah migrate:up. Seluruh isi file jalan dalam satu transaksi, dan
// ditolak kalau tabel meetings/words/kanji sudah berisi data.

import { readFileSync } from "node:fs";
import pg from "pg";

async function main() {
  const sql = readFileSync("db/seed-demo.sql", "utf8");
  const client = new pg.Client({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  await client.connect();
  try {
    await client.query(sql);
    console.log(
      "Data demo dimuat: meeting c1 (hiragana), c2 (katakana), m1 (kanji).",
    );
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
