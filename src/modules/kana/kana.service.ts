import type { FastifyInstance } from "fastify";
import type {
  Kana,
  KanaGroup,
  KanaGroupParams,
  KanaList,
  KanaListRow,
  KanaScript,
} from "./kana.schema.js";

type KanaRow = {
  char: string;
  romaji: string;
  tip: string | null;
};

type KanaGroupRow = {
  key: string;
  script: KanaScript;
  row_char: string;
};

function toKana(row: KanaRow): Kana {
  return {
    char: row.char,
    romaji: row.romaji,
    tip: row.tip,
  };
}

export function createKanaService(app: FastifyInstance) {
  return {
    async getKanaGroupByKey(input: KanaGroupParams): Promise<KanaGroup> {
      const { rows } = await app.pg.query<KanaGroupRow>(
        `
        SELECT
          "key",
          script,
          row_char
        FROM
          kana_groups
        WHERE
          "key" = $1;
        `,
        [input.key],
      );
      const group = rows[0];
      if (!group) {
        throw app.httpErrors.notFound(`Kana group "${input.key}" not found`);
      }

      return {
        key: group.key,
        script: group.script,
        rowChar: group.row_char,
        kana: await this.getKanaByGroup(input),
      };
    },
    async getKanaByGroup(input: KanaGroupParams): Promise<Kana[]> {
      const { key } = input;
      const { rows } = await app.pg.query<KanaRow>(
        `
        SELECT 
          k.char,
          k.romaji,
          k.tip
        FROM
          kana_groups kg
        JOIN
          kana k ON k.group_key = kg."key"
        WHERE
          kg."key" = $1
        ORDER BY
          order_no;
        `,
        [key],
      );
      return rows.map(toKana);
    },
    /** Semua kana, dipisah hiragana/katakana, per baris あかさたな. */
    async listKana(): Promise<KanaList> {
      const { rows } = await app.pg.query<{
        script: "hiragana" | "katakana";
        group_key: string;
        row_char: string;
        char: string;
        romaji: string;
        order_no: number;
      }>(
        // Urutan row_char di Unicode sudah mengikuti urutan あかさたな (juga untuk katakana).
        `SELECT kg.script, kg.key AS group_key, kg.row_char, k.char, k.romaji, k.order_no
         FROM kana k
         JOIN kana_groups kg ON kg.key = k.group_key
         ORDER BY kg.script, kg.row_char, k.order_no`,
      );

      const result: KanaList = { hiragana: [], katakana: [] };
      let current: KanaListRow | null = null;
      for (const r of rows) {
        if (!current || current.groupKey !== r.group_key) {
          current = { groupKey: r.group_key, rowChar: r.row_char, chars: [] };
          result[r.script].push(current);
        }
        current.chars.push({
          char: r.char,
          romaji: r.romaji,
          position: r.order_no,
        });
      }
      return result;
    },
  };
}

export type KanaService = ReturnType<typeof createKanaService>;
