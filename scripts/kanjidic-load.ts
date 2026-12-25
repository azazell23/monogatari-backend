// Mengisi ulang tabel kanjidic_entries dari kanjidic2-en (jmdict-simplified).
//
//   npm run kanjidic:load
//   npm run kanjidic:load -- --kanjidic data/kanjidic2-en-3.6.2.json
//
// Jalankan sekali setelah migrate, lalu minimal sebulan sekali dengan rilis terbaru
// (syarat lisensi EDRDG). Isi lama diganti dalam satu transaksi.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";

const { values: args } = parseArgs({
  options: { kanjidic: { type: "string" } },
});

type KdReading = { type: string; value: string };
type KdMeaning = { lang: string; value: string };
type KdChar = {
  literal: string;
  misc: {
    grade: number | null;
    strokeCounts: number[];
    frequency: number | null;
  };
  readingMeaning: {
    groups: { readings: KdReading[]; meanings: KdMeaning[] }[];
  } | null;
};

function findFile(): string {
  if (args.kanjidic) return args.kanjidic;
  const file = existsSync("data")
    ? readdirSync("data")
        .filter((f) => /^kanjidic2-en-.*\.json$/.test(f))
        .sort()
        .at(-1)
    : undefined;
  if (!file)
    throw new Error(
      "File data/kanjidic2-en-*.json tidak ditemukan. Pakai --kanjidic <path>.",
    );
  return join("data", file);
}

async function main() {
  const path = findFile();
  const kd = JSON.parse(readFileSync(path, "utf8")) as {
    dictDate?: string;
    characters: KdChar[];
  };

  const rows = kd.characters.map((c) => {
    const groups = c.readingMeaning?.groups ?? [];
    const readings = groups.flatMap((g) => g.readings);
    return {
      char: c.literal,
      meanings: groups
        .flatMap((g) => g.meanings)
        .filter((m) => m.lang === "en")
        .map((m) => m.value),
      on_yomi: readings.filter((r) => r.type === "ja_on").map((r) => r.value),
      kun_yomi: readings.filter((r) => r.type === "ja_kun").map((r) => r.value),
      stroke_count: c.misc.strokeCounts[0] ?? null,
      grade: c.misc.grade ?? null,
      frequency: c.misc.frequency ?? null,
    };
  });

  const client = new pg.Client({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE kanjidic_entries");
    const BATCH = 5000;
    for (let i = 0; i < rows.length; i += BATCH) {
      await client.query(
        `INSERT INTO kanjidic_entries (char, meanings, on_yomi, kun_yomi, stroke_count, grade, frequency)
         SELECT char, meanings, on_yomi, kun_yomi, stroke_count, grade, frequency
         FROM jsonb_to_recordset($1::jsonb) AS x(
           char text, meanings text[], on_yomi text[], kun_yomi text[],
           stroke_count smallint, grade smallint, frequency smallint)`,
        [JSON.stringify(rows.slice(i, i + BATCH))],
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
  console.log(`KANJIDIC2 ${kd.dictDate ?? ""}: ${rows.length} kanji dimuat.`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
