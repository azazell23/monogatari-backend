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
  id: Type.Integer(),
  text: Type.String(),
  reading: Type.Union([Type.String(), Type.Null()]),
  romaji: Type.Union([Type.String(), Type.Null()]),
  category: WordCategory,
  meaning: Type.Union([Type.String(), Type.Null()]),
  usageNote: Type.Union([Type.String(), Type.Null()]),
  extraNote: Type.Union([Type.String(), Type.Null()]),
  pos: Type.Union([Type.String(), Type.Null()]),
  level: Type.Union([Type.String(), Type.Null()]),
  jmdictId: Type.Union([Type.Integer(), Type.Null()]),
  forms: Type.Array(WordForm),
});
export type Word = Static<typeof Word>;

export const WordParams = Type.Object({
  word_id: Type.Integer({ minimum: 1 }),
});
export type WordParams = Static<typeof WordParams>;

// ---- Kosakata ------------------------------------------------------------------

export const WordListItem = Type.Object({
  id: Type.Integer(),
  text: Type.String(),
  furigana: Type.Union([Type.String(), Type.Null()]),
  romaji: Type.String(),
  meaning: Type.Union([Type.String(), Type.Null()]),
  meetingId: Type.String(), // meeting pertama tempat kata ini muncul di cerita
});
export type WordListItem = Static<typeof WordListItem>;

export const WordList = Type.Array(WordListItem);
export type WordList = Static<typeof WordList>;
