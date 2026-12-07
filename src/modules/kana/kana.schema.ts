import Type, { type Static } from "typebox";

export const KanaScript = Type.Union([
  Type.Literal("hiragana"),
  Type.Literal("katakana"),
]);
export type KanaScript = Static<typeof KanaScript>;

// One character (row of the kana table)
export const Kana = Type.Object({
  char: Type.String(),
  romaji: Type.String(),
  tip: Type.Union([Type.String(), Type.Null()]),
  exampleWord: Type.Union([Type.String(), Type.Null()]),
  exampleGloss: Type.Union([Type.String(), Type.Null()]),
});
export type Kana = Static<typeof Kana>;

// One kana row (kana_groups) with its characters
export const KanaGroup = Type.Object({
  key: Type.String(),
  script: KanaScript,
  rowChar: Type.String(),
  kana: Type.Array(Kana),   // ordered by order_no
});
export type KanaGroup = Static<typeof KanaGroup>;

// Optional: params if you expose GET /kana-groups/:key later
export const KanaGroupParams = Type.Object({
  key: Type.String({ pattern: "^(hira|kata)_[a-z]+$" }),
});
export type KanaGroupParams = Static<typeof KanaGroupParams>;