import Type, { type Static } from "typebox";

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

// Story selalu dibuat bersama meeting-nya (POST /admin/meeting/create).
export const CreateStory = Type.Object(
  {
    // Kosongkan untuk memakai s_<id meeting>, misalnya s_m1.
    id: Type.Optional(Type.String({ pattern: "^[a-z0-9_-]+$", maxLength: 50 })),
    title: Type.String({ minLength: 1 }),
    series: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    partNo: Type.Optional(
      Type.Union([Type.Integer({ minimum: 1 }), Type.Null()]),
    ),
    image: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    scenes: Type.Array(CreateScene, { minItems: 1 }),
  },
  { additionalProperties: false },
);
export type CreateStory = Static<typeof CreateStory>;

// ---------- kata yang dipakai story (relasi line_tokens → words) ----------

const storyWordFields = {
  id: Type.Integer(),
  text: Type.String(),
  furigana: Type.Union([Type.String(), Type.Null()]),
  meaning: Type.Union([Type.String(), Type.Null()]),
  // "human" = sudah dicek admin; selain itu (deepl / null) wajib dicek sebelum publish
  meaningSource: Type.Union([Type.String(), Type.Null()]),
  tokenCount: Type.Integer(), // berapa kali kata ini muncul di story
};

export const StoryWord = Type.Object(storyWordFields);
export type StoryWord = Static<typeof StoryWord>;

export const CreatedStoryWord = Type.Object({
  ...storyWordFields,
  isNew: Type.Boolean(), // true = baru dibuat dari JMdict waktu story ini disimpan
});
export type CreatedStoryWord = Static<typeof CreatedStoryWord>;

export const UnresolvedToken = Type.Object({
  scene: Type.Integer(), // nomor scene, mulai 1
  line: Type.Integer(), // nomor baris di scene itu, mulai 1
  surface: Type.String(),
  reason: Type.Union([
    Type.Literal("name"), // nama diri (固有名詞)
    Type.Literal("unknown"), // tidak dikenal kuromoji
    Type.Literal("not_in_dict"), // tidak ada di JMdict
  ]),
});

// ---------- hasil simpan story ----------

export const CreateStoryResult = Type.Object({
  id: Type.String(),
  sceneCount: Type.Integer(),
  lineCount: Type.Integer(),
  tokenCount: Type.Integer(),
  // Semua kata yang ditautkan token story ini, baru maupun yang sudah ada.
  words: Type.Array(CreatedStoryWord),
  // Token yang tersimpan tanpa kata, perlu dicek admin.
  unresolved: Type.Array(UnresolvedToken),
});
export type CreateStoryResult = Static<typeof CreateStoryResult>;

// ---------- story lengkap untuk form admin (GET meeting) ----------

export const AdminStory = Type.Object({
  id: Type.String(),
  title: Type.String(),
  series: Type.Union([Type.String(), Type.Null()]),
  partNo: Type.Union([Type.Integer(), Type.Null()]),
  image: Type.Union([Type.String(), Type.Null()]),
  scenes: Type.Array(
    Type.Object({
      id: Type.Integer(),
      orderNo: Type.Integer(),
      bg: Type.Union([Type.String(), Type.Null()]),
      caption: Type.Union([Type.String(), Type.Null()]),
      lines: Type.Array(
        Type.Object({
          id: Type.Integer(),
          orderNo: Type.Integer(),
          speaker: Type.String(),
          translation: Type.Union([Type.String(), Type.Null()]),
          tokens: Type.Array(
            Type.Object({
              id: Type.Integer(),
              orderNo: Type.Integer(),
              surface: Type.String(),
              wordId: Type.Union([Type.Integer(), Type.Null()]),
            }),
          ),
        }),
      ),
    }),
  ),
  words: Type.Array(StoryWord),
});
export type AdminStory = Static<typeof AdminStory>;
