import Type, { type Static } from "typebox";
import { QuestionSetKind, QuestionType } from "./question.schema.js";

// Format soal pilihan ganda (type "choice"):
//   prompt  : { "text": "食" }
//   options : ["ショク", "ドウ", "シ", "ジキ"]   ← frontend yang mengacak urutan
//   answer  : { "index": 0 }                    ← posisi jawaban benar di options

export const AdminQuestion = Type.Object({
  id: Type.Integer(),
  orderNo: Type.Integer(),
  type: QuestionType,
  label: Type.Union([Type.String(), Type.Null()]),
  prompt: Type.Unknown(),
  options: Type.Unknown(),
  answer: Type.Unknown(),
  // Soal karakter hasil generate (ex_<meeting>_c): hint diisi sistem (arti kanji),
  // explanation kosong. Soal setelah story (ex_<meeting>_as): keduanya diisi admin.
  explanation: Type.Union([Type.String(), Type.Null()]),
  hint: Type.Union([Type.String(), Type.Null()]),
  // Huruf yang ditanya (hanya soal karakter hasil generate; tidak bisa diubah lewat PUT)
  kanaChar: Type.Union([Type.String(), Type.Null()]),
  kanjiChar: Type.Union([Type.String(), Type.Null()]),
});
export type AdminQuestion = Static<typeof AdminQuestion>;

export const AdminQuestionSet = Type.Object({
  id: Type.String(),
  meetingId: Type.String(),
  kind: QuestionSetKind,
  title: Type.Union([Type.String(), Type.Null()]),
  timeLimitSec: Type.Union([Type.Integer(), Type.Null()]),
  questions: Type.Array(AdminQuestion),
});
export type AdminQuestionSet = Static<typeof AdminQuestionSet>;

// ---------- generate ----------

export const GenerateSetBody = Type.Object(
  { meetingId: Type.String({ minLength: 1 }) },
  { additionalProperties: false },
);
export type GenerateSetBody = Static<typeof GenerateSetBody>;

export const QuestionSetIdParams = Type.Object({
  setId: Type.String({ minLength: 1 }),
});
export type QuestionSetIdParams = Static<typeof QuestionSetIdParams>;

// ---------- simpan isi form (PUT) ----------

export const QuestionInput = Type.Object(
  {
    id: Type.Optional(Type.Integer({ minimum: 1 })), // ada = ubah soal lama, tidak ada = soal baru
    type: QuestionType,
    label: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    prompt: Type.Unknown(),
    options: Type.Unknown(),
    answer: Type.Unknown(),
    // explanation & hint: tidak dikirim = isi lama dipertahankan; null = dikosongkan.
    explanation: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    hint: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  },
  { additionalProperties: false },
);
export type QuestionInput = Static<typeof QuestionInput>;

export const ReplaceQuestionsBody = Type.Object(
  // Seluruh soal set ini sesuai urutan di form. Soal yang tidak dikirim dihapus.
  { questions: Type.Array(QuestionInput, { maxItems: 100 }) },
  { additionalProperties: false },
);
export type ReplaceQuestionsBody = Static<typeof ReplaceQuestionsBody>;
