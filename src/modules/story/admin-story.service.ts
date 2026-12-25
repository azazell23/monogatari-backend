import type { FastifyInstance } from "fastify";
import { tokenizeLine, type StoryToken } from "../../lib/tokenize.js";
import {
  wordKey,
  type WordRequest,
  type WordResolver,
} from "../word/word.resolver.js";
import type { CreateStory, CreateStoryResult } from "./admin-story.schema.js";

type IdOrderRow = { id: number; order_no: number };
type LineIdRow = { id: number; scene_id: number; order_no: number };

export function createStoryAdminService(
  app: FastifyInstance,
  words: WordResolver,
) {
  return {
    async createStory(input: CreateStory): Promise<CreateStoryResult> {
      // Cek di awal supaya tidak membuang waktu (dan kuota DeepL) untuk id yang sudah dipakai.
      const { rows: taken } = await app.pg.query(
        "SELECT 1 FROM stories WHERE id = $1",
        [input.id],
      );
      if (taken.length > 0)
        throw app.httpErrors.conflict(`Story ${input.id} sudah ada`);

      // ---- 1. Pecah semua baris jadi token (belum menyentuh database) ----
      const scenes = input.scenes.map((scene) => ({
        ...scene,
        lines: scene.lines.map((line) => ({
          ...line,
          tokens: tokenizeLine(app.tokenizer, line.text),
        })),
      }));

      // ---- 2. Kumpulkan kata unik, cari / siapkan di luar transaksi ----
      const requests: WordRequest[] = [];
      for (const scene of scenes) {
        for (const line of scene.lines) {
          for (const t of line.tokens) {
            if (t.base === null || t.reading === null) continue;
            if (t.kind !== "create" && t.kind !== "link") continue;
            requests.push({
              text: t.base,
              reading: t.reading,
              create: t.kind === "create",
              context: line.text,
            });
          }
        }
      }
      const prepared = await words.prepare(requests);
      const notInDict = new Set(
        prepared.notInDict.map((w) => wordKey(w.text, w.reading)),
      );

      // ---- 3. Simpan semuanya dalam satu transaksi ----
      try {
        return await app.pg.transact(async (client) => {
          const wordIds = await words.insert(client, prepared);
          const wordIdOf = (t: StoryToken) =>
            t.base !== null && t.reading !== null
              ? (wordIds.get(wordKey(t.base, t.reading)) ?? null)
              : null;

          await client.query(
            `INSERT INTO stories (id, title, tag, series, part_no, tip, image)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              input.id,
              input.title,
              input.tag ?? null,
              input.series ?? null,
              input.partNo ?? null,
              input.tip ?? null,
              input.image ?? null,
            ],
          );

          // order_no diambil dari posisi di array, mulai 1.
          const { rows: sceneRows } = await client.query<IdOrderRow>(
            `INSERT INTO scenes (story_id, order_no, bg, caption)
             SELECT $1, * FROM unnest($2::smallint[], $3::text[], $4::text[])
             RETURNING id, order_no`,
            [
              input.id,
              scenes.map((_, i) => i + 1),
              scenes.map((s) => s.bg ?? null),
              scenes.map((s) => s.caption ?? null),
            ],
          );
          const sceneId = new Map(sceneRows.map((r) => [r.order_no, r.id]));

          const lineInput = scenes.flatMap((scene, si) =>
            scene.lines.map((line, li) => ({
              sceneId: sceneId.get(si + 1)!,
              orderNo: li + 1,
              line,
            })),
          );
          const { rows: lineRows } = await client.query<LineIdRow>(
            `INSERT INTO story_lines (scene_id, order_no, speaker, translation)
             SELECT * FROM unnest($1::int[], $2::smallint[], $3::text[], $4::text[])
             RETURNING id, scene_id, order_no`,
            [
              lineInput.map((l) => l.sceneId),
              lineInput.map((l) => l.orderNo),
              lineInput.map((l) => l.line.speaker),
              lineInput.map((l) => l.line.translation ?? null),
            ],
          );
          const lineId = new Map(
            lineRows.map((r) => [`${r.scene_id}:${r.order_no}`, r.id]),
          );

          const tokenInput = lineInput.flatMap((l) =>
            l.line.tokens.map((t, ti) => ({
              lineId: lineId.get(`${l.sceneId}:${l.orderNo}`)!,
              orderNo: ti + 1,
              surface: t.surface,
              wordId: wordIdOf(t),
            })),
          );
          await client.query(
            `INSERT INTO line_tokens (line_id, order_no, surface, word_id)
             SELECT * FROM unnest($1::int[], $2::smallint[], $3::text[], $4::int[])`,
            [
              tokenInput.map((t) => t.lineId),
              tokenInput.map((t) => t.orderNo),
              tokenInput.map((t) => t.surface),
              tokenInput.map((t) => t.wordId),
            ],
          );

          // Laporan untuk admin: token yang tersimpan tanpa kata.
          const unresolved: CreateStoryResult["unresolved"] = [];
          scenes.forEach((scene, si) =>
            scene.lines.forEach((line, li) =>
              line.tokens.forEach((t) => {
                const reason =
                  t.kind === "name" || t.kind === "unknown"
                    ? t.kind
                    : t.kind === "create" &&
                        t.base !== null &&
                        t.reading !== null &&
                        notInDict.has(wordKey(t.base, t.reading))
                      ? "not_in_dict"
                      : null;
                if (reason)
                  unresolved.push({
                    scene: si + 1,
                    line: li + 1,
                    surface: t.surface,
                    reason,
                  });
              }),
            ),
          );

          return {
            id: input.id,
            sceneCount: sceneRows.length,
            lineCount: lineRows.length,
            tokenCount: tokenInput.length,
            newWords: prepared.toCreate
              .map((w) => ({
                id: wordIds.get(wordKey(w.text, w.reading)) ?? 0,
                text: w.text,
                reading: w.reading,
                meaning: w.meaning,
              }))
              .filter((w) => w.id !== 0),
            unresolved,
          };
        });
      } catch (err) {
        // Dua admin menyimpan id yang sama di waktu yang hampir bersamaan.
        const e = err as { code?: string; table?: string };
        if (e.code === "23505" && e.table === "stories") {
          throw app.httpErrors.conflict(`Story ${input.id} sudah ada`);
        }
        throw err;
      }
    },
  };
}

export type StoryAdminService = ReturnType<typeof createStoryAdminService>;
