import Type, { type Static } from "typebox";
import { Question } from "../question/question.schema.js";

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

// Kartu = soal latihan yang diulang dengan jadwal FSRS.
export const Flashcard = Type.Object({
  id: Type.String(),
  questionId: Type.Integer(),
  setId: Type.String(), // ex_<meeting>_c / ex_<meeting>_as
  meetingId: Type.Union([Type.String(), Type.Null()]), // null untuk kartu dari soal simulasi
  // Bacaan/audio bersama untuk soal grup simulasi (prompt soal pertama grup). null kalau tidak ada.
  stimulus: Type.Unknown(),
  // Isi soal untuk ditampilkan (prompt, options, answer, hint, kanaChar/kanjiChar, ...)
  question: Question,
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
});
export type Flashcard = Static<typeof Flashcard>;

export const NewFlashcard = Type.Object(
  { questionId: Type.Integer({ minimum: 1 }) },
  { additionalProperties: false },
);
export type NewFlashcard = Static<typeof NewFlashcard>;

// Client hanya melaporkan hasil jawaban. Rating FSRS dihitung backend.
export const ReviewFlashcard = Type.Object(
  {
    // UUID v4 yang dibuat client sekali per review; kiriman ulang memakai id yang sama.
    clientId: Type.String({ format: "uuid" }),
    correct: Type.Boolean(),
    // Lama menjawab sejak kartu tampil sampai user memilih jawaban.
    durationMs: Type.Integer({ minimum: 0, maximum: 86_400_000 }),
    // true kalau hint dibuka sebelum menjawab.
    helpUsed: Type.Optional(Type.Boolean({ default: false })),
    // Waktu user menjawab (penting untuk review offline). Kosong = waktu server.
    reviewedAt: Type.Optional(Type.String({ format: "date-time" })),
  },
  { additionalProperties: false },
);
export type ReviewFlashcard = Static<typeof ReviewFlashcard>;

// 1 Again (Lupa), 2 Hard (Sulit), 3 Good (Bisa), 4 Easy (Mudah)
export const FlashcardRatingValue = Type.Union([
  Type.Literal(1),
  Type.Literal(2),
  Type.Literal(3),
  Type.Literal(4),
]);
export type FlashcardRatingValue = Static<typeof FlashcardRatingValue>;

export const FlashcardReviewResult = Type.Object({
  card: Flashcard,
  review: Type.Object({
    rating: FlashcardRatingValue,
    correct: Type.Boolean(),
    helpUsed: Type.Boolean(),
    durationMs: Type.Integer(),
    reviewedAt: Type.String({ format: "date-time" }),
  }),
});
export type FlashcardReviewResult = Static<typeof FlashcardReviewResult>;

export const FlashcardParams = Type.Object({
  id: Type.String({ pattern: "^[1-9][0-9]*$" }),
});
export type FlashcardParams = Static<typeof FlashcardParams>;
