import Type, { type Static } from "typebox";

export const FlashcardKind = Type.Union([
  Type.Literal("word"),
  Type.Literal("kana"),
  Type.Literal("kanji"),
  Type.Literal("question"),
]);
export type FlashcardKind = Static<typeof FlashcardKind>;

export const FlashcardState = Type.Union([
  Type.Literal(0),
  Type.Literal(1),
  Type.Literal(2),
  Type.Literal(3),
]);
export type FlashcardState = Static<typeof FlashcardState>;

const NullableDateTime = Type.Union([
  Type.String({ format: "date-time" }),
  Type.Null(),
]);

const FlashcardFields = {
  id: Type.String(),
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
};

export const Flashcard = Type.Union([
  Type.Object({
    ...FlashcardFields,
    kind: Type.Literal("word"),
    wordId: Type.Integer(),
    kanaChar: Type.Null(),
    kanjiChar: Type.Null(),
    questionId: Type.Null(),
  }),
  Type.Object({
    ...FlashcardFields,
    kind: Type.Literal("kana"),
    wordId: Type.Null(),
    kanaChar: Type.String(),
    kanjiChar: Type.Null(),
    questionId: Type.Null(),
  }),
  Type.Object({
    ...FlashcardFields,
    kind: Type.Literal("kanji"),
    wordId: Type.Null(),
    kanaChar: Type.Null(),
    kanjiChar: Type.String(),
    questionId: Type.Null(),
  }),
  Type.Object({
    ...FlashcardFields,
    kind: Type.Literal("question"),
    wordId: Type.Null(),
    kanaChar: Type.Null(),
    kanjiChar: Type.Null(),
    questionId: Type.Integer(),
  }),
]);
export type Flashcard = Static<typeof Flashcard>;

export const NewFlashcard = Type.Object(
  {
    wordId: Type.Optional(Type.Integer({ minimum: 1 })),
    kanaChar: Type.Optional(Type.String({ minLength: 1 })),
    kanjiChar: Type.Optional(Type.String({ minLength: 1 })),
    questionId: Type.Optional(Type.Integer({ minimum: 1 })),
  },
  { additionalProperties: false },
);
export type NewFlashcard = Static<typeof NewFlashcard>;

export const FlashcardParams = Type.Object({
  id: Type.String({ pattern: "^[1-9][0-9]*$" }),
});
export type FlashcardParams = Static<typeof FlashcardParams>;
