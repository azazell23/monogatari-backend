import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { tokenizeLine, type StoryToken } from "../../lib/tokenize.js";
import {
  wordKey,
  type PreparedWords,
  type WordRequest,
  type WordResolver,
} from "../word/word.resolver.js";
import type {
  AdminStory,
  CreateScene,
  CreateStory,
  CreateStoryLine,
  CreateStoryResult,
  StoryWord,
} from "./admin-story.schema.js";

type IdOrderRow = { id: number; order_no: number };
type LineIdRow = { id: number; scene_id: number; order_no: number };
type StoryWordRow = {
  id: number;
  text: string;
  furigana: string | null;
  meaning: string | null;
  meaning_source: string | null;
  token_count: number;
};

/** Hasil langkah di luar transaksi: kalimat sudah dipecah, kata sudah dicari/disiapkan. */
type TokenizedLine = CreateStoryLine & { tokens: StoryToken[] };
type TokenizedScene = Omit<CreateScene, "lines"> & { lines: TokenizedLine[] };

export type PreparedStory = {
  input: CreateStory;
  scenes: TokenizedScene[];
  words: PreparedWords;
  notInDict: Set<string>;
};

export const defaultStoryId = (meetingId: string) => `s_${meetingId}`;

const toStoryWord = (r: StoryWordRow): StoryWord => ({
  id: r.id,
  text: r.text,
  furigana: r.furigana,
  meaning: r.meaning,
  meaningSource: r.meaning_source,
  tokenCount: r.token_count,
});

// Kata yang ditautkan token story, beserta jumlah kemunculannya.
// Dipakai juga untuk cek publish: semua kata ini harus "human".
const STORY_WORDS_SQL = `
  SELECT w.id, w.text, w.furigana, w.meaning, w.meaning_source, count(*)::int AS token_count
  FROM stories s
  JOIN scenes sc ON sc.story_id = s.id
  JOIN story_lines sl ON sl.scene_id = sc.id
  JOIN line_tokens lt ON lt.line_id = sl.id
  JOIN words w ON w.id = lt.word_id
  WHERE s.id = $1
  GROUP BY w.id
  ORDER BY min(sc.order_no), min(sl.order_no), min(lt.order_no)`;

export function createStoryAdminService(
  app: FastifyInstance,
  words: WordResolver,
) {
  return {
    /** Di LUAR transaksi: pecah kalimat, cari kata, siapkan kata baru (JMdict + DeepL). */
    async prepare(input: CreateStory): Promise<PreparedStory> {
      const scenes = input.scenes.map((scene) => ({
        ...scene,
        lines: scene.lines.map((line) => ({
          ...line,
          tokens: tokenizeLine(app.tokenizer, line.text),
        })),
      }));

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
      return {
        input,
        scenes,
        words: prepared,
        notInDict: new Set(
          prepared.notInDict.map((w) => wordKey(w.text, w.reading)),
        ),
      };
    },

    /** Di DALAM transaksi: kata baru → story → scene → baris → token. */
    async insert(
      client: PoolClient,
      meetingId: string,
      storyId: string,
      prepared: PreparedStory,
    ): Promise<CreateStoryResult> {
      const { input, scenes } = prepared;
      const wordIds = await words.insert(client, prepared.words);
      const wordIdOf = (t: StoryToken) =>
        t.base !== null && t.reading !== null
          ? (wordIds.get(wordKey(t.base, t.reading)) ?? null)
          : null;

      await client.query(
        `INSERT INTO stories (id, meeting_id, title, series, part_no, image)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          storyId,
          meetingId,
          input.title,
          input.series ?? null,
          input.partNo ?? null,
          input.image ?? null,
        ],
      );

      // order_no diambil dari posisi di array, mulai 1.
      const { rows: sceneRows } = await client.query<IdOrderRow>(
        `INSERT INTO scenes (story_id, order_no, bg, caption)
         SELECT $1, * FROM unnest($2::smallint[], $3::text[], $4::text[])
         RETURNING id, order_no`,
        [
          storyId,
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

      // Token yang tersimpan tanpa kata.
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
                    prepared.notInDict.has(wordKey(t.base, t.reading))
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

      const newIds = new Set(
        prepared.words.toCreate.flatMap((w) => {
          const id = wordIds.get(wordKey(w.text, w.reading));
          return id === undefined ? [] : [id];
        }),
      );
      const { rows: storyWords } = await client.query<StoryWordRow>(
        STORY_WORDS_SQL,
        [storyId],
      );

      return {
        id: storyId,
        sceneCount: sceneRows.length,
        lineCount: lineRows.length,
        tokenCount: tokenInput.length,
        words: storyWords.map((r) => ({
          ...toStoryWord(r),
          isNew: newIds.has(r.id),
        })),
        unresolved,
      };
    },

    /** Story lengkap milik meeting (untuk form admin), atau null kalau belum ada. */
    async findByMeeting(meetingId: string): Promise<AdminStory | null> {
      const { rows: stories } = await app.pg.query<{
        id: string;
        title: string;
        series: string | null;
        part_no: number | null;
        image: string | null;
      }>(
        "SELECT id, title, series, part_no, image FROM stories WHERE meeting_id = $1",
        [meetingId],
      );
      const story = stories[0];
      if (!story) return null;

      const [{ rows: tokenRows }, { rows: wordRows }] = await Promise.all([
        app.pg.query<{
          scene_id: number;
          scene_order: number;
          bg: string | null;
          caption: string | null;
          line_id: number | null;
          line_order: number | null;
          speaker: string | null;
          translation: string | null;
          token_id: number | null;
          token_order: number | null;
          surface: string | null;
          word_id: number | null;
        }>(
          `SELECT sc.id AS scene_id, sc.order_no AS scene_order, sc.bg, sc.caption,
                  sl.id AS line_id, sl.order_no AS line_order, sl.speaker, sl.translation,
                  lt.id AS token_id, lt.order_no AS token_order, lt.surface, lt.word_id
           FROM scenes sc
           LEFT JOIN story_lines sl ON sl.scene_id = sc.id
           LEFT JOIN line_tokens lt ON lt.line_id = sl.id
           WHERE sc.story_id = $1
           ORDER BY sc.order_no, sl.order_no, lt.order_no`,
          [story.id],
        ),
        app.pg.query<StoryWordRow>(STORY_WORDS_SQL, [story.id]),
      ]);

      const scenes: AdminStory["scenes"] = [];
      for (const r of tokenRows) {
        let scene = scenes.at(-1);
        if (scene?.id !== r.scene_id) {
          scene = {
            id: r.scene_id,
            orderNo: r.scene_order,
            bg: r.bg,
            caption: r.caption,
            lines: [],
          };
          scenes.push(scene);
        }
        if (r.line_id === null) continue;
        let line = scene.lines.at(-1);
        if (line?.id !== r.line_id) {
          line = {
            id: r.line_id,
            orderNo: r.line_order!,
            speaker: r.speaker!,
            translation: r.translation,
            tokens: [],
          };
          scene.lines.push(line);
        }
        if (r.token_id !== null) {
          line.tokens.push({
            id: r.token_id,
            orderNo: r.token_order!,
            surface: r.surface!,
            wordId: r.word_id,
          });
        }
      }

      return {
        id: story.id,
        title: story.title,
        series: story.series,
        partNo: story.part_no,
        image: story.image,
        scenes,
        words: wordRows.map(toStoryWord),
      };
    },
  };
}

export type StoryAdminService = ReturnType<typeof createStoryAdminService>;
