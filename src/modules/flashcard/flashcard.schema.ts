import Type, { type Static } from "typebox";

export const FlashcardKind = Type.Union([
  Type.Literal("word"),
  Type.Literal("kana"),
  Type.Literal("kanji"),
  Type.Literal("custom"),
]);
export type FlashcardKind = Static<typeof FlashcardKind>;

export const FlashcardSource = Type.Union([
  Type.Literal("meeting"),
  Type.Literal("sim_wrong"),
  Type.Literal("custom"),
]);
export type FlashcardSource = Static<typeof FlashcardSource>;

export const FlashcardState = Type.Union([
  Type.Literal(0),
  Type.Literal(1),
  Type.Literal(2),
  Type.Literal(3),
]);
export type FlashcardState = Static<typeof FlashcardState>;

const NullableText = Type.Union([Type.String(), Type.Null()]);
const NullableDateTime = Type.Union([
  Type.String({ format: "date-time" }),
  Type.Null(),
]);

const FlashcardFields = {
  id: Type.String(),
  cardKey: Type.String({ minLength: 1 }),
  source: Type.Union([FlashcardSource, Type.Null()]),
  sourceMeetingId: NullableText,
  addedAt: Type.String({ format: "date-time" }),
  due: Type.String({ format: "date-time" }),
  stability: Type.Number({ minimum: 0 }),
  difficulty: Type.Number({ minimum: 0, maximum: 10 }),
  elapsedDays: Type.Integer({ minimum: 0 }),
  scheduledDays: Type.Integer({ minimum: 0 }),
  learningSteps: Type.Integer({ minimum: 0 }),
  reps: Type.Integer({ minimum: 0 }),
  lapses: Type.Integer({ minimum: 0 }),
  state: FlashcardState,
  lastReview: NullableDateTime,
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: NullableDateTime,
};

const NewFlashcardSource = {
  source: FlashcardSource,
  sourceMeetingId: NullableText,
};

const NewWordFlashcard = Type.Object(
  {
    ...NewFlashcardSource,
    kind: Type.Literal("word"),
    wordId: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

const NewKanaFlashcard = Type.Object(
  {
    ...NewFlashcardSource,
    kind: Type.Literal("kana"),
    kanaChar: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

const NewKanjiFlashcard = Type.Object(
  {
    ...NewFlashcardSource,
    kind: Type.Literal("kanji"),
    kanjiChar: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

const NewCustomFlashcard = Type.Object(
  {
    ...NewFlashcardSource,
    kind: Type.Literal("custom"),
    front: Type.String(),
    back: Type.String(),
  },
  { additionalProperties: false },
);

const WordFlashcard = Type.Object({
  ...FlashcardFields,
  kind: Type.Literal("word"),
  wordId: Type.String({ minLength: 1 }),
  kanaChar: Type.Null(),
  kanjiChar: Type.Null(),
  front: NullableText,
  back: NullableText,
});

const KanaFlashcard = Type.Object({
  ...FlashcardFields,
  kind: Type.Literal("kana"),
  wordId: Type.Null(),
  kanaChar: Type.String({ minLength: 1 }),
  kanjiChar: Type.Null(),
  front: NullableText,
  back: NullableText,
});

const KanjiFlashcard = Type.Object({
  ...FlashcardFields,
  kind: Type.Literal("kanji"),
  wordId: Type.Null(),
  kanaChar: Type.Null(),
  kanjiChar: Type.String({ minLength: 1 }),
  front: NullableText,
  back: NullableText,
});

const CustomFlashcard = Type.Object({
  ...FlashcardFields,
  kind: Type.Literal("custom"),
  wordId: Type.Null(),
  kanaChar: Type.Null(),
  kanjiChar: Type.Null(),
  front: Type.String(),
  back: Type.String(),
});

export const Flashcard = Type.Union([
  WordFlashcard,
  KanaFlashcard,
  KanjiFlashcard,
  CustomFlashcard,
]);
export type Flashcard = Static<typeof Flashcard>;

export const NewFlashcard = Type.Union([
  NewWordFlashcard,
  NewKanaFlashcard,
  NewKanjiFlashcard,
  NewCustomFlashcard,
]);
export type NewFlashcard = Static<typeof NewFlashcard>;
