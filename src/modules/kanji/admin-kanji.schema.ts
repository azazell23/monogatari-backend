import Type, { type Static } from "typebox";

export const MIN_NEW_KANJI = 1; // kanji per meeting
export const MAX_NEW_KANJI = 3;

// ---------- bentuk kanji untuk admin ----------

export const KanjiWord = Type.Object({
  id: Type.Integer(),
  text: Type.String(),
  furigana: Type.Union([Type.String(), Type.Null()]),
  meaning: Type.Union([Type.String(), Type.Null()]),
});
export type KanjiWord = Static<typeof KanjiWord>;

export const AdminKanji = Type.Object({
  char: Type.String(),
  meaning: Type.Union([Type.String(), Type.Null()]),
  // "deepl" = draf mesin, belum dicek; "human" = sudah diverifikasi/diisi admin
  meaningSource: Type.Union([Type.String(), Type.Null()]),
  story: Type.Union([Type.String(), Type.Null()]),
  // Dipisah "、". On'yomi katakana (ショク), kun'yomi format KANJIDIC2 (た.べる).
  readingOnYomi: Type.Union([Type.String(), Type.Null()]),
  readingKunYomi: Type.Union([Type.String(), Type.Null()]),
  note: Type.Union([Type.String(), Type.Null()]),
  words: Type.Array(KanjiWord), // contoh kata (kanji_words)
});
export type AdminKanji = Static<typeof AdminKanji>;

export const KanjiCharParams = Type.Object({
  char: Type.String({ minLength: 1 }),
});
export type KanjiCharParams = Static<typeof KanjiCharParams>;

export const KanjiWordParams = Type.Object({
  char: Type.String({ minLength: 1 }),
  wordId: Type.Integer({ minimum: 1 }),
});
export type KanjiWordParams = Static<typeof KanjiWordParams>;

// ---------- generate ----------

export const GenerateKanjiBody = Type.Object(
  {
    // Ketik langsung kanjinya, misalnya "食飲". Selain kanji (spasi, koma, kana) diabaikan.
    chars: Type.String({ minLength: 1, maxLength: 50 }),
  },
  { additionalProperties: false },
);
export type GenerateKanjiBody = Static<typeof GenerateKanjiBody>;

export const GenerateKanjiResult = Type.Object({
  kanji: Type.Array(
    Type.Object({
      ...AdminKanji.properties,
      isNew: Type.Boolean(), // false = sudah ada sebelumnya, datanya tidak diubah
    }),
  ),
  notInDict: Type.Array(Type.String()), // tidak ada di KANJIDIC2, tidak dibuat
});
export type GenerateKanjiResult = Static<typeof GenerateKanjiResult>;

// ---------- edit ----------

export const UpdateKanjiBody = Type.Object(
  {
    meaning: Type.Optional(Type.String({ minLength: 1 })),
    story: Type.Optional(Type.String()),
    readingOnYomi: Type.Optional(Type.String()),
    readingKunYomi: Type.Optional(Type.String()),
    note: Type.Optional(Type.String()),
  },
  { additionalProperties: false },
);
export type UpdateKanjiBody = Static<typeof UpdateKanjiBody>;

export const AddKanjiWordBody = Type.Object(
  { wordId: Type.Integer({ minimum: 1 }) },
  { additionalProperties: false },
);
export type AddKanjiWordBody = Static<typeof AddKanjiWordBody>;
