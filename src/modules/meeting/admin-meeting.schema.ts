import Type, { type Static } from "typebox";
import {
  AdminKanji,
  GenerateKanjiResult,
} from "../kanji/admin-kanji.schema.js";
import { AdminQuestionSet } from "../question/admin-question.schema.js";
import {
  AdminStory,
  CreateStory,
  CreateStoryResult,
} from "../story/admin-story.schema.js";

export const MeetingStatus = Type.Union([
  Type.Literal("draft"),
  Type.Literal("published"),
]);
export const LearnType = Type.Union([
  Type.Literal("kana"),
  Type.Literal("kanji"),
]);

export const AdminMeetingInfo = Type.Object({
  id: Type.String(),
  orderNo: Type.Integer(),
  phaseId: Type.Integer(),
  title: Type.String(),
  subtitle: Type.Union([Type.String(), Type.Null()]),
  learnType: Type.Union([LearnType, Type.Null()]),
  kanaGroupKey: Type.Union([Type.String(), Type.Null()]),
  status: MeetingStatus,
});
export type AdminMeetingInfo = Static<typeof AdminMeetingInfo>;

export const MeetingIdParams = Type.Object({
  id: Type.String({ minLength: 1 }),
});
export type MeetingIdParams = Static<typeof MeetingIdParams>;

// ---------- cek publish ----------

export const PublishBlocker = Type.Object({
  type: Type.Union([
    Type.Literal("story"),
    Type.Literal("word"),
    Type.Literal("kanji"),
    Type.Literal("question_set"),
    Type.Literal("question"),
  ]),
  ref: Type.Union([Type.String(), Type.Null()]), // id kata / kanji / set / soal
  text: Type.Union([Type.String(), Type.Null()]), // tulisan kata/kanji, untuk ditampilkan
  reason: Type.String(),
});
export type PublishBlocker = Static<typeof PublishBlocker>;

export const PublishCheck = Type.Object({
  canPublish: Type.Boolean(),
  blockers: Type.Array(PublishBlocker),
});
export type PublishCheck = Static<typeof PublishCheck>;

// ---------- create (pre-generate meeting kanji) ----------

export const CreateMeetingBody = Type.Object(
  {
    id: Type.String({ pattern: "^[a-z0-9_-]+$", maxLength: 30 }), // m1, m2, ...
    orderNo: Type.Optional(Type.Integer({ minimum: 1 })), // kosong = urutan terakhir + 1
    phaseId: Type.Integer({ minimum: 1 }),
    title: Type.String({ minLength: 1 }),
    subtitle: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    // Kanji yang diajarkan, diketik langsung ("食働"), 1–3 kanji.
    kanji: Type.String({ minLength: 1, maxLength: 50 }),
    story: CreateStory,
  },
  { additionalProperties: false },
);
export type CreateMeetingBody = Static<typeof CreateMeetingBody>;

export const CreateMeetingResult = Type.Object({
  meeting: AdminMeetingInfo,
  story: CreateStoryResult,
  kanji: GenerateKanjiResult,
  exercise: AdminQuestionSet, // ex_<meeting>_c
});
export type CreateMeetingResult = Static<typeof CreateMeetingResult>;

// ---------- detail (buka lagi draft) ----------

export const AdminKanaChar = Type.Object({
  char: Type.String(),
  romaji: Type.String(),
  orderNo: Type.Integer(),
  words: Type.Array(
    Type.Object({
      id: Type.Integer(),
      text: Type.String(),
      furigana: Type.Union([Type.String(), Type.Null()]),
      meaning: Type.Union([Type.String(), Type.Null()]),
    }),
  ),
});

export const AdminMeetingDetail = Type.Object({
  meeting: AdminMeetingInfo,
  story: Type.Union([AdminStory, Type.Null()]),
  // Terisi sesuai learnType: kanji untuk meeting kanji, kana untuk meeting kana.
  kanji: Type.Union([Type.Array(AdminKanji), Type.Null()]),
  kana: Type.Union([Type.Array(AdminKanaChar), Type.Null()]),
  exercises: Type.Object({
    kanji: Type.Union([AdminQuestionSet, Type.Null()]), // ex_<meeting>_c
    story: Type.Union([AdminQuestionSet, Type.Null()]), // ex_<meeting>_as
  }),
  publishCheck: PublishCheck,
});
export type AdminMeetingDetail = Static<typeof AdminMeetingDetail>;

// ---------- edit info ----------

export const UpdateMeetingBody = Type.Object(
  {
    orderNo: Type.Optional(Type.Integer({ minimum: 1 })),
    phaseId: Type.Optional(Type.Integer({ minimum: 1 })),
    title: Type.Optional(Type.String({ minLength: 1 })),
    subtitle: Type.Optional(Type.String()),
  },
  { additionalProperties: false },
);
export type UpdateMeetingBody = Static<typeof UpdateMeetingBody>;
