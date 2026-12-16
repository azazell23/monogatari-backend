import Type, { type Static } from "typebox";
import { Word } from "../word/word.schema.js";

export const StoryTag = Type.Union([
  Type.Literal("harian"),
  Type.Literal("kerja"),
]);
export type StoryTag = Static<typeof StoryTag>;

export const LineToken = Type.Object({
  id: Type.Integer(),
  surface: Type.String(),
  furigana: Type.Union([Type.String(), Type.Null()]),
  romaji: Type.Union([Type.String(), Type.Null()]),
  word: Type.Union([Word, Type.Null()]),
});
export type LineToken = Static<typeof LineToken>;

export const StoryLine = Type.Object({
  id: Type.Integer(),
  speaker: Type.String(),
  translation: Type.Union([Type.String(), Type.Null()]),
  tokens: Type.Array(LineToken),
});
export type StoryLine = Static<typeof StoryLine>;

export const Scene = Type.Object({
  id: Type.Integer(),
  bg: Type.Union([Type.String(), Type.Null()]),
  caption: Type.Union([Type.String(), Type.Null()]),
  lines: Type.Array(StoryLine),
});
export type Scene = Static<typeof Scene>;

export const Story = Type.Object({
  id: Type.String(),
  title: Type.String(),
  tag: Type.Union([StoryTag, Type.Null()]),
  series: Type.Union([Type.String(), Type.Null()]),
  partNo: Type.Union([Type.Integer(), Type.Null()]),
  tip: Type.Union([Type.String(), Type.Null()]),
  image: Type.Union([Type.String(), Type.Null()]),
  scenes: Type.Array(Scene),
});
export type Story = Static<typeof Story>;

export const SimplerStory = Type.Omit(Story, ["scenes"]);
export type SimplerStory = Static<typeof SimplerStory>;

export const StoryParams = Type.Object({
  id: Type.String({ minLength: 1 }),
});
export type StoryParams = Static<typeof StoryParams>;
