// Membuat file migrasi baru di folder migrations/ dengan nomor urut otomatis.
// Pemakaian: npm run migrate:create -- nama-migrasi
// Kalau nama berformat create-<nama>-table, template CREATE/DROP TABLE diisi otomatis.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const name = process.argv.slice(2).join("-").trim().replace(/\s+/g, "-");
if (!name) {
  console.error(
    "Migration name must be filled. Ex: npm run migrate:create -- create-users-table",
  );
  process.exit(1);
}

const dir = join(import.meta.dirname, "..", "migrations");
const last = existsSync(dir)
  ? (readdirSync(dir)
      .map((f) => /^(\d+)-/.exec(f)?.[1])
      .filter(Boolean)
      .map(Number)
      .sort((a, b) => a - b)
      .pop() ?? 0)
  : 0;
const prefix = String(last + 1).padStart(5, "0");
const filename = `${prefix}-${name}.ts`;

// create-kana-groups-table -> kana_groups
const match = /^create-(.+)-table$/.exec(name);
const table = match?.[1]?.replace(/-/g, "_");

const upSql = table
  ? `CREATE TABLE ${table} (
      
    );`
  : "";
const downSql = table ? `DROP TABLE IF EXISTS ${table};` : "";

const template = `import type { Client } from 'pg'

export async function up (client: Client) {
  await client.query(\`
    ${upSql}
  \`)
}

export async function down (client: Client) {
  await client.query(\`
    ${downSql}
  \`)
}
`;

writeFileSync(join(dir, filename), template);
console.log(`Created migration: migrations/${filename}`);
