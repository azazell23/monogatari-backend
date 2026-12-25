import type { FastifyInstance } from "fastify";
import type { AdminWord, UpdateWordBody } from "./admin-word.schema.js";

type WordRow = {
  id: number;
  text: string;
  furigana: string | null;
  romaji: string;
  meaning: string | null;
  meaning_source: string | null;
  usage_note: string | null;
  extra_note: string | null;
  pos: string | null;
};

const toAdminWord = (r: WordRow): AdminWord => ({
  id: r.id,
  text: r.text,
  furigana: r.furigana,
  romaji: r.romaji,
  meaning: r.meaning,
  meaningSource: r.meaning_source,
  usageNote: r.usage_note,
  extraNote: r.extra_note,
  pos: r.pos,
});

export function createWordAdminService(app: FastifyInstance) {
  return {
    /** Ubah arti/catatan dan tandai arti sudah dicek (meaning_source = human). */
    async update(id: number, body: UpdateWordBody): Promise<AdminWord> {
      const { rows } = await app.pg.query<{ meaning: string | null }>(
        "SELECT meaning FROM words WHERE id = $1",
        [id],
      );
      const word = rows[0];
      if (!word) throw app.httpErrors.notFound(`Kata ${id} tidak ditemukan`);
      if (!body.meaning && !word.meaning) {
        throw app.httpErrors.badRequest(
          `Arti kata ${id} masih kosong, isi meaning dulu`,
        );
      }

      const { rows: updated } = await app.pg.query<WordRow>(
        `UPDATE words SET
           meaning        = COALESCE($2, meaning),
           meaning_source = 'human',
           usage_note     = COALESCE($3, usage_note),
           extra_note     = COALESCE($4, extra_note)
         WHERE id = $1
         RETURNING id, text, furigana, romaji, meaning, meaning_source, usage_note, extra_note, pos`,
        [
          id,
          body.meaning ?? null,
          body.usageNote ?? null,
          body.extraNote ?? null,
        ],
      );
      return toAdminWord(updated[0]!);
    },
  };
}

export type WordAdminService = ReturnType<typeof createWordAdminService>;
