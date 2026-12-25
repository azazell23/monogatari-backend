import Type, { type Static } from "typebox";

export const StoryTag = Type.Union([
  Type.Literal("harian"),
  Type.Literal("kerja"),
]);
export type StoryTag = Static<typeof StoryTag>;

// ---------- input dari admin ----------

export const CreateStoryLine = Type.Object(
  {
    speaker: Type.String({ minLength: 1 }),
    text: Type.String({ minLength: 1 }), // kalimat Jepang biasa, dipecah oleh backend
    translation: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  },
  { additionalProperties: false },
);
export type CreateStoryLine = Static<typeof CreateStoryLine>;

export const CreateScene = Type.Object(
  {
    bg: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    caption: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    lines: Type.Array(CreateStoryLine, { minItems: 1 }),
  },
  { additionalProperties: false },
);
export type CreateScene = Static<typeof CreateScene>;

export const CreateStory = Type.Object(
  {
    id: Type.String({ pattern: "^[a-z0-9_-]+$", maxLength: 50 }), // s1, s2, ...
    title: Type.String({ minLength: 1 }),
    tag: Type.Optional(Type.Union([StoryTag, Type.Null()])),
    series: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    partNo: Type.Optional(
      Type.Union([Type.Integer({ minimum: 1 }), Type.Null()]),
    ),
    tip: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    image: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    scenes: Type.Array(CreateScene, { minItems: 1 }),
  },
  { additionalProperties: false },
);
export type CreateStory = Static<typeof CreateStory>;

// ---------- hasil untuk admin ----------

export const CreatedWord = Type.Object({
  id: Type.Integer(),
  text: Type.String(),
  reading: Type.String(),
  meaning: Type.Union([Type.String(), Type.Null()]), // null = DeepL dimatikan/gagal, isi manual
});

export const CreateStoryResult = Type.Object({
  id: Type.String(),
  sceneCount: Type.Integer(),
  lineCount: Type.Integer(),
  tokenCount: Type.Integer(),
  // Kata yang baru dibuat dari JMdict: artinya perlu dicek admin.
  newWords: Type.Array(CreatedWord),
  // Token yang tersimpan tanpa kata, perlu dicek admin.
  unresolved: Type.Array(
    Type.Object({
      scene: Type.Integer(), // nomor scene, mulai 1
      line: Type.Integer(), // nomor baris di scene itu, mulai 1
      surface: Type.String(),
      reason: Type.Union([
        Type.Literal("name"), // nama diri (固有名詞)
        Type.Literal("unknown"), // tidak dikenal kuromoji
        Type.Literal("not_in_dict"), // tidak ada di JMdict
      ]),
    }),
  ),
});
export type CreateStoryResult = Static<typeof CreateStoryResult>;
