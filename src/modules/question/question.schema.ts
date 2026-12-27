import Type, { type Static } from "typebox";

export const QuestionSetKind = Type.Union([
  Type.Literal("latihan"), // soal latihan meeting (ex_<meeting>_c, ex_<meeting>_as)
  Type.Literal("simulasi"), // simulasi JFT-Basic
]);
export type QuestionSetKind = Static<typeof QuestionSetKind>;

export const QuestionType = Type.Union([
  Type.Literal("choice"),
  Type.Literal("listen"),
  Type.Literal("order"),
  Type.Literal("match"),
]);
export type QuestionType = Static<typeof QuestionType>;

// One question
export const Question = Type.Object({
  id: Type.Integer(), // ← suggested: needed later for attempt_answers
  type: QuestionType, // ← suggested: the app needs it to know how to render
  label: Type.Union([Type.String(), Type.Null()]),
  prompt: Type.Unknown(), // jsonb, shape differs per question type
  options: Type.Unknown(), // jsonb
  answer: Type.Unknown(), // jsonb
  explanation: Type.Union([Type.String(), Type.Null()]),
  // null = frontend memakai romaji/furigana dari prompt sebagai bantuan
  hint: Type.Union([Type.String(), Type.Null()]),
  // Huruf yang ditanya, untuk soal karakter hasil generate (null di soal buatan admin)
  kanaChar: Type.Union([Type.String(), Type.Null()]),
  kanjiChar: Type.Union([Type.String(), Type.Null()]),
});
export type Question = Static<typeof Question>;

// One question set with its questions
export const QuestionSet = Type.Object({
  id: Type.String(), // ← suggested
  kind: QuestionSetKind,
  title: Type.Union([Type.String(), Type.Null()]),
  timeLimitSec: Type.Union([Type.Integer(), Type.Null()]),
  questions: Type.Array(Question),
});
export type QuestionSet = Static<typeof QuestionSet>;

// GET /v1/question-sets/:id
export const QuestionSetParams = Type.Object({
  set_id: Type.String({ minLength: 1 }),
});
export type QuestionSetParams = Static<typeof QuestionSetParams>;
