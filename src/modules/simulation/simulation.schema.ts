import Type, { type Static } from "typebox";
import { QuestionType } from "../question/question.schema.js";

const DateTime = Type.String({ format: "date-time" });
const NullableDateTime = Type.Union([DateTime, Type.Null()]);

// Jawaban pilihan ganda: index asli opsi (bukan posisi tombol setelah diacak).
export const ChoiceAnswer = Type.Object(
  { index: Type.Integer({ minimum: 0 }) },
  { additionalProperties: false },
);
export type ChoiceAnswer = Static<typeof ChoiceAnswer>;

export const JftLevel = Type.Union([
  Type.Literal("A1"),
  Type.Literal("A2.1"),
  Type.Literal("A2.2"),
  Type.Null(), // di bawah 145
]);
export type JftLevel = Static<typeof JftLevel>;

// ---- Params & body ------------------------------------------------------------

export const SimulationSetParams = Type.Object({
  setId: Type.String({ minLength: 1 }),
});
export type SimulationSetParams = Static<typeof SimulationSetParams>;

export const AttemptParams = Type.Object({
  attemptId: Type.String({ pattern: "^[1-9][0-9]*$" }),
});
export type AttemptParams = Static<typeof AttemptParams>;

export const AttemptSectionParams = Type.Object({
  attemptId: Type.String({ pattern: "^[1-9][0-9]*$" }),
  sectionId: Type.Integer({ minimum: 1 }),
});
export type AttemptSectionParams = Static<typeof AttemptSectionParams>;

export const AttemptQuestionParams = Type.Object({
  attemptId: Type.String({ pattern: "^[1-9][0-9]*$" }),
  questionId: Type.Integer({ minimum: 1 }),
});
export type AttemptQuestionParams = Static<typeof AttemptQuestionParams>;

export const StartAttemptBody = Type.Object(
  {
    // UUID v4 dari client, sekali per percobaan mulai tes. Kiriman ulang memakai id yang sama.
    clientId: Type.String({ format: "uuid" }),
  },
  { additionalProperties: false },
);
export type StartAttemptBody = Static<typeof StartAttemptBody>;

export const SaveAnswerBody = Type.Object(
  {
    answer: ChoiceAnswer,
    timeMs: Type.Optional(Type.Integer({ minimum: 0, maximum: 86_400_000 })),
  },
  { additionalProperties: false },
);
export type SaveAnswerBody = Static<typeof SaveAnswerBody>;

// ---- Daftar simulasi ----------------------------------------------------------

export const StartBlockReason = Type.Union([
  Type.Literal("ATTEMPT_IN_PROGRESS"), // masih ada tes berjalan
  Type.Literal("DAILY_LIMIT"), // sudah mengerjakan simulasi hari ini
  Type.Literal("TICKET_REQUIRED"), // bukan Premium dan tidak punya tiket
]);
export type StartBlockReason = Static<typeof StartBlockReason>;

export const SimulationSummary = Type.Object({
  setId: Type.String(),
  title: Type.Union([Type.String(), Type.Null()]),
  totalQuestions: Type.Integer(),
  // Jumlah soal per bagian, urut seperti di tes.
  sections: Type.Array(
    Type.Object({
      sectionId: Type.Integer(),
      orderNo: Type.Integer(),
      name: Type.String(),
      totalQuestions: Type.Integer(),
    }),
  ),
  timeLimitSec: Type.Integer(),
  // Hanya menghitung tes yang sudah selesai. 0 = belum pernah dikerjakan.
  attemptCount: Type.Integer(),
  // Perkiraan skor tertinggi (10-250) dari tes yang sudah selesai; null kalau belum pernah.
  bestScore: Type.Union([Type.Integer(), Type.Null()]),
  // Tes terakhir yang sudah selesai; null kalau belum pernah.
  lastAttempt: Type.Union([
    Type.Object({
      attemptId: Type.String(),
      finishedAt: DateTime,
      rawScore: Type.Integer(), // jumlah jawaban benar
      total: Type.Integer(), // jumlah soal
      scaledScore: Type.Integer(), // perkiraan skor 10-250
    }),
    Type.Null(),
  ]),
});
export type SimulationSummary = Static<typeof SimulationSummary>;

// Tanpa before/after: dibuka di simulasi pertama yang belum pernah diselesaikan.
// after=<setId> → 10 sesudahnya, before=<setId> → 10 sebelumnya (urut setId).
export const SimulationListQuery = Type.Object(
  {
    before: Type.Optional(Type.String({ minLength: 1 })),
    after: Type.Optional(Type.String({ minLength: 1 })),
  },
  { additionalProperties: false },
);
export type SimulationListQuery = Static<typeof SimulationListQuery>;

export const SimulationList = Type.Object({
  // Aturan mulai tes berlaku untuk semua paket sekaligus (satu simulasi per hari).
  canStart: Type.Boolean(),
  blockedBy: Type.Union([StartBlockReason, Type.Null()]),
  paidWith: Type.Union([Type.Literal("premium"), Type.Literal("ticket")]),
  simulations: Type.Array(SimulationSummary),
  // Kirim sebagai ?before= untuk memuat simulasi sebelumnya; null = sudah paling awal.
  prevCursor: Type.Union([Type.String(), Type.Null()]),
  // Kirim sebagai ?after= untuk memuat simulasi sesudahnya; null = sudah paling akhir.
  nextCursor: Type.Union([Type.String(), Type.Null()]),
});
export type SimulationList = Static<typeof SimulationList>;

// ---- State tes yang sedang berjalan ---------------------------------------------

export const SectionStatus = Type.Union([
  Type.Literal("waiting"),
  Type.Literal("active"),
  Type.Literal("locked"),
]);
export type SectionStatus = Static<typeof SectionStatus>;

export const AttemptSection = Type.Object({
  sectionId: Type.Integer(),
  orderNo: Type.Integer(),
  name: Type.String(),
  status: SectionStatus,
  total: Type.Integer(),
  answered: Type.Integer(),
});
export type AttemptSection = Static<typeof AttemptSection>;

// Soal saat tes berjalan: TANPA answer dan explanation.
export const AttemptQuestion = Type.Object({
  id: Type.Integer(),
  sectionId: Type.Integer(),
  orderNo: Type.Integer(),
  groupNo: Type.Union([Type.Integer(), Type.Null()]),
  type: QuestionType,
  label: Type.Union([Type.String(), Type.Null()]),
  prompt: Type.Unknown(),
  options: Type.Unknown(),
  chosen: Type.Union([ChoiceAnswer, Type.Null()]),
});
export type AttemptQuestion = Static<typeof AttemptQuestion>;

export const AttemptState = Type.Object({
  attemptId: Type.String(),
  setId: Type.String(),
  deadline: DateTime,
  serverNow: DateTime,
  activeSectionId: Type.Union([Type.Integer(), Type.Null()]), // null = semua bagian terkunci, tinggal finish
  sections: Type.Array(AttemptSection),
  questions: Type.Array(AttemptQuestion), // soal bagian aktif saja
});
export type AttemptState = Static<typeof AttemptState>;

// ---- Hasil ---------------------------------------------------------------------

export const ResultSection = Type.Object({
  sectionId: Type.Integer(),
  name: Type.String(),
  correct: Type.Integer(),
  total: Type.Integer(),
  percent: Type.Integer(),
});

export const ResultQuestion = Type.Object({
  id: Type.Integer(),
  sectionId: Type.Integer(),
  orderNo: Type.Integer(),
  groupNo: Type.Union([Type.Integer(), Type.Null()]),
  type: QuestionType,
  label: Type.Union([Type.String(), Type.Null()]),
  prompt: Type.Unknown(),
  options: Type.Unknown(),
  chosen: Type.Union([ChoiceAnswer, Type.Null()]),
  answer: Type.Unknown(),
  isCorrect: Type.Boolean(), // belum dijawab = salah
  explanation: Type.Union([Type.String(), Type.Null()]),
});

export const AttemptResult = Type.Object({
  attemptId: Type.String(),
  setId: Type.String(),
  startedAt: DateTime,
  finishedAt: DateTime,
  rawScore: Type.Integer(),
  total: Type.Integer(),
  scaledScore: Type.Integer(), // perkiraan skor 10-250
  level: JftLevel,
  sections: Type.Array(ResultSection),
  weakestSectionId: Type.Union([Type.Integer(), Type.Null()]),
  cardsCreated: Type.Integer(),
  questions: Type.Array(ResultQuestion),
});
export type AttemptResult = Static<typeof AttemptResult>;

// 409 dari GET /attempts/active saat waktu tes sudah habis.
export const AttemptExpiredError = Type.Object({
  statusCode: Type.Literal(409),
  code: Type.Literal("ATTEMPT_EXPIRED"),
  error: Type.String(),
  message: Type.String(),
  attemptId: Type.String(), // panggil POST /attempts/:attemptId/finish
});
