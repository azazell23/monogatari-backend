// Mengisi ulang tabel jmdict_entries dari jmdict-simplified + conjugations.json.
//
//   npm run jmdict:load
//   npm run jmdict:load -- --jmdict data/jmdict-eng-3.6.2.json --conj data/conjugations.json
//
// Jalankan sekali setelah migrate, lalu minimal sebulan sekali dengan rilis
// JMdict terbaru (syarat lisensi EDRDG). Isi lama dihapus dan diganti dalam satu
// transaksi, jadi server tetap bisa membaca tabel selama proses berjalan.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";

const { values: args } = parseArgs({
  options: {
    jmdict: { type: "string" },
    conj: { type: "string", default: "data/conjugations.json" },
  },
});

type JmText = { text: string; common: boolean };
type JmWord = { id: string; kanji: JmText[]; kana: JmText[]; sense: unknown[] };
type ConjEntry = { id: string };

function findJmdict(): string {
  if (args.jmdict) return args.jmdict;
  const file = existsSync("data")
    ? readdirSync("data")
        .filter((f) => /^jmdict-eng-\d.*\.json$/.test(f))
        .sort()
        .at(-1)
    : undefined;
  if (!file)
    throw new Error(
      "File data/jmdict-eng-*.json tidak ditemukan. Pakai --jmdict <path>.",
    );
  return join("data", file);
}

async function main() {
  const jmPath = findJmdict();
  const jm = JSON.parse(readFileSync(jmPath, "utf8")) as {
    dictDate?: string;
    words: JmWord[];
  };

  const conj = new Map<string, ConjEntry>();
  if (existsSync(args.conj!)) {
    const data = JSON.parse(readFileSync(args.conj!, "utf8")) as {
      entries: ConjEntry[];
    };
    for (const e of data.entries) conj.set(e.id, e);
  } else {
    console.warn(`${args.conj} tidak ada — kata baru dibuat tanpa word_forms.`);
  }

  const rows = jm.words.map((w) => ({
    id: Number(w.id),
    kanji: w.kanji.map((k) => k.text),
    kana: w.kana.map((k) => k.text),
    common: w.kanji.some((k) => k.common) || w.kana.some((k) => k.common),
    sense: w.sense,
    conjugation: conj.get(w.id) ?? null,
  }));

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
    await client.query("TRUNCATE jmdict_entries");
    const BATCH = 5000;
    for (let i = 0; i < rows.length; i += BATCH) {
      await client.query(
        `INSERT INTO jmdict_entries (id, kanji, kana, common, sense, conjugation)
         SELECT id, kanji, kana, common, sense, conjugation
         FROM jsonb_to_recordset($1::jsonb)
           AS x(id integer, kanji text[], kana text[], common boolean, sense jsonb, conjugation jsonb)`,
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

  const withConj = rows.filter((r) => r.conjugation).length;
  console.log(
    `JMdict ${jm.dictDate ?? ""}: ${rows.length} entri dimuat (${withConj} punya tabel konjugasi).`,
  );
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
