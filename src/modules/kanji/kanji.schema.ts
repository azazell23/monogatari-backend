import Type, { type Static } from "typebox";

export const KanjiPart = Type.Object({
  part: Type.String(),
  note: Type.Union([Type.String(), Type.Null()]),
});
export type KanjiPart = Static<typeof KanjiPart>;

export const KanjiExample = Type.Object({
  word: Type.String(),
  reading: Type.String(),
  romaji: Type.String(),
  meaning: Type.String(),
});
export type KanjiExample = Static<typeof KanjiExample>;

export const Kanji = Type.Object({
  char: Type.String(),
  meaning: Type.String(),
  story: Type.Union([Type.String(), Type.Null()]),
  exampleSentence: Type.Union([Type.Unknown(), Type.Null()]),
  exampleTranslation: Type.Union([Type.String(), Type.Null()]),
  level: Type.Union([Type.String(), Type.Null()]),
  parts: Type.Array(KanjiPart),
  examples: Type.Array(KanjiExample),
});
export type Kanji = Static<typeof Kanji>;

export const MeetingKanji = Type.Object({
  kanjiChar: Type.String(),
});
export type MeetingKanji = Static<typeof MeetingKanji>;

export const KanjiParams = Type.Object({
  kanji_char: Type.String({ minLength: 1 }),
});
export type KanjiParams = Static<typeof KanjiParams>;