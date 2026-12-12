import Type, { type Static } from "typebox";

export const WordCategory = Type.Union([Type.Literal("k"), Type.Literal("g")]);
export type WordCategory = Static<typeof WordCategory>;

export const WordForm = Type.Object({
  form: Type.String(),
  formType: Type.String(),
  romaji: Type.Union([Type.String(), Type.Null()]),
  note: Type.Union([Type.String(), Type.Null()]),
});
export type WordForm = Static<typeof WordForm>;

export const Word = Type.Object({
  id: Type.String(),
  text: Type.String(),
  reading: Type.Union([Type.String(), Type.Null()]),
  romaji: Type.Union([Type.String(), Type.Null()]),
  category: WordCategory,
  meaning: Type.String(),
  usageNote: Type.Union([Type.String(), Type.Null()]),
  extraNote: Type.Union([Type.String(), Type.Null()]),
  pos: Type.Union([Type.String(), Type.Null()]),
  level: Type.Union([Type.String(), Type.Null()]),
  jmdictId: Type.Union([Type.Integer(), Type.Null()]),
  forms: Type.Array(WordForm),
});
export type Word = Static<typeof Word>;

export const WordParams = Type.Object({
  word_id: Type.String({ minLength: 1 }),
});
export type WordParams = Static<typeof WordParams>;
