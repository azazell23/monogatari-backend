import type { FastifyInstance } from "fastify";
import type {
  Kana,
  KanaGroup,
  KanaGroupParams,
  KanaScript,
} from "./kana.schema.js";

type KanaRow = {
  char: string;
  romaji: string;
  tip: string | null;
  example_word: string | null;
  example_gloss: string | null;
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
    exampleWord: row.example_word,
    exampleGloss: row.example_gloss,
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
        throw app.httpErrors.notFound(
          `Kana group "${input.key}" not found`,
        );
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
          k.tip,
          k.example_word,
          k.example_gloss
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
  };
}

export type KanaService = ReturnType<typeof createKanaService>;
