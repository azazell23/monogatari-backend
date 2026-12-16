import type { FastifyInstance } from "fastify";
import type {
  LineToken,
  Scene,
  SimplerStory,
  Story,
  StoryLine,
  StoryParams,
  StoryTag,
} from "./story.schema.js";
import type { Word } from "../word/word.schema.js";
import type { WordService } from "../word/word.service.js";

type StoryRow = {
  id: string;
  title: string;
  tag: StoryTag | null;
  series: string | null;
  part_no: number | null;
  tip: string | null;
  image: string | null;
};

type SceneRow = {
  id: number;
  bg: string | null;
  caption: string | null;
};

type StoryLineRow = {
  id: number;
  scene_id: number;
  speaker: string;
  translation: string | null;
};

type LineTokenRow = {
  id: number;
  line_id: number;
  surface: string;
  furigana: string | null;
  romaji: string | null;
  word_id: string | null;
};

function toLineToken(row: LineTokenRow, word: Word | null): LineToken {
  return {
    id: row.id,
    surface: row.surface,
    furigana: row.furigana,
    romaji: row.romaji,
    word,
  };
}

function toStoryLine(row: StoryLineRow, tokens: LineToken[]): StoryLine {
  return {
    id: row.id,
    speaker: row.speaker,
    translation: row.translation,
    tokens,
  };
}

function toScene(row: SceneRow, lines: StoryLine[]): Scene {
  return {
    id: row.id,
    bg: row.bg,
    caption: row.caption,
    lines,
  };
}

function toSimplerStory(row: StoryRow): SimplerStory {
  return {
    id: row.id,
    title: row.title,
    tag: row.tag,
    series: row.series,
    partNo: row.part_no,
    tip: row.tip,
    image: row.image,
  };
}

export function createStoryService(app: FastifyInstance, words: WordService) {
  return {
    async getStoryById(input: StoryParams): Promise<Story> {
      const { rows: storyRows } = await app.pg.query<StoryRow>(
        `
        SELECT
          id,
          title,
          tag,
          series,
          part_no,
          tip,
          image
        FROM
          stories
        WHERE
          id = $1;
        `,
        [input.id],
      );
      const story = storyRows[0];
      if (!story) {
        throw app.httpErrors.notFound(`Story "${input.id}" not found`);
      }

      const { rows: scenes } = await app.pg.query<SceneRow>(
        `
        SELECT
          id,
          bg,
          caption
        FROM
          scenes
        WHERE
          story_id = $1
        ORDER BY
          order_no;
        `,
        [input.id],
      );

      const sceneIds = scenes.map((scene) => scene.id);
      let storyLines: StoryLineRow[] = [];
      if (sceneIds.length > 0) {
        const { rows } = await app.pg.query<StoryLineRow>(
          `
          SELECT
            id,
            scene_id,
            speaker,
            translation
          FROM
            story_lines
          WHERE
            scene_id = ANY($1)
          ORDER BY
            scene_id,
            order_no;
          `,
          [sceneIds],
        );
        storyLines = rows;
      }

      const lineIds = storyLines.map((line) => line.id);
      let lineTokens: LineTokenRow[] = [];
      if (lineIds.length > 0) {
        const { rows } = await app.pg.query<LineTokenRow>(
          `
          SELECT
            id,
            line_id,
            order_no,
            surface,
            furigana,
            romaji,
            word_id
          FROM
            line_tokens
          WHERE
            line_id = ANY($1)
          ORDER BY
            line_id,
            order_no;
          `,
          [lineIds],
        );
        lineTokens = rows;
      }

      const wordIds = [
        ...new Set(
          lineTokens
            .map((token) => token.word_id)
            .filter((wordId): wordId is string => wordId !== null),
        ),
      ];
      const wordsById = await words.getByIds(wordIds);

      const tokensByLineId = new Map<number, LineToken[]>();
      for (const line of storyLines) {
        tokensByLineId.set(line.id, []);
      }
      for (const token of lineTokens) {
        let word: Word | null = null;
        if (token.word_id !== null) {
          const foundWord = wordsById.get(token.word_id);
          if (!foundWord) {
            throw app.httpErrors.internalServerError(
              `Story token references missing word "${token.word_id}"`,
            );
          }
          word = foundWord;
        }

        const tokens = tokensByLineId.get(token.line_id);
        if (!tokens) {
          throw app.httpErrors.internalServerError(
            `Story token references missing line "${token.line_id}"`,
          );
        }
        tokens.push(toLineToken(token, word));
      }

      const linesBySceneId = new Map<number, StoryLine[]>();
      for (const scene of scenes) {
        linesBySceneId.set(scene.id, []);
      }
      for (const line of storyLines) {
        linesBySceneId
          .get(line.scene_id)
          ?.push(toStoryLine(line, tokensByLineId.get(line.id) ?? []));
      }

      return {
        id: story.id,
        title: story.title,
        tag: story.tag,
        series: story.series,
        partNo: story.part_no,
        tip: story.tip,
        image: story.image,
        scenes: scenes.map((scene) =>
          toScene(scene, linesBySceneId.get(scene.id) ?? []),
        ),
      };
    },

    async getSimplerStoryById(input: StoryParams): Promise<SimplerStory> {
      const { rows: storyRows } = await app.pg.query<StoryRow>(
        ` 
        SELECT
          id, 
          title,
          tag,
          series,
          part_no,
          tip,
          image
        FROM
          stories
        WHERE
          id = $1;
        `,
        [input.id],
      );
      const story = storyRows[0];
      if (!story) {
        throw app.httpErrors.notFound(`Story "${input.id}" not found`);
      }
      return toSimplerStory(story);
    },
  };
}

export type StoryService = ReturnType<typeof createStoryService>;
