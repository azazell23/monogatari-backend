import Type, { type Static } from "typebox";
import { KanaGroup } from "../kana/kana.schema.js";
import { Kanji } from "../kanji/kanji.schema.js";
import { QuestionSet } from "../question/question.schema.js";
import { SimplerStory, Story } from "../story/story.schema.js";

export const MeetingLearnType = Type.Union([
  Type.Literal("kana"),
  Type.Literal("kanji"),
]);
export type MeetingLearnType = Static<typeof MeetingLearnType>;

export const MeetingStatus = Type.Union([
  Type.Literal("draft"),
  Type.Literal("published"),
]);
export type MeetingStatus = Static<typeof MeetingStatus>;

export const MeetingPhase = Type.Object({
  id: Type.Integer(),
  name: Type.String(),
  subtitle: Type.Union([Type.String(), Type.Null()]),
});
export type MeetingPhase = Static<typeof MeetingPhase>;

export const KanaLearningContent = Type.Object({
  type: Type.Literal("kana"),
  group: KanaGroup,
});
export type KanaLearningContent = Static<typeof KanaLearningContent>;

export const KanjiLearningContent = Type.Object({
  type: Type.Literal("kanji"),
  kanji: Type.Array(Kanji),
});
export type KanjiLearningContent = Static<typeof KanjiLearningContent>;

export const MeetingLearningContent = Type.Union([
  KanaLearningContent,
  KanjiLearningContent,
  Type.Null(),
]);
export type MeetingLearningContent = Static<typeof MeetingLearningContent>;

/*
  main object for meeting, which includes all the necessary information about a meeting, including its phase, title, status, learning content, story, and exercise.
*/
export const Meeting = Type.Object({
  id: Type.String(),
  phase: MeetingPhase,
  title: Type.String(),
  status: MeetingStatus,
  learnType: Type.Union([MeetingLearnType, Type.Null()]),
  newChars: Type.Union([Type.String(), Type.Null()]),
  learningContent: MeetingLearningContent,
  story: Type.Union([Story, Type.Null()]),
  exercises: Type.Object({
    afterLearning: Type.Union([QuestionSet, Type.Null()]),
    afterStory: Type.Union([QuestionSet, Type.Null()]),
  }),
});
export type Meeting = Static<typeof Meeting>;

export const MeetingProgress = Type.Object({
  startedOn: Type.String({ format: "date" }),
  learnDoneAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
  storyDoneAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
  exerciseDoneAt: Type.Union([
    Type.String({ format: "date-time" }),
    Type.Null(),
  ]),
});
export type MeetingProgress = Static<typeof MeetingProgress>;

export const MeetingWithProgress = Type.Object({
  meeting: Meeting,
  progress: MeetingProgress,
});
export type MeetingWithProgress = Static<typeof MeetingWithProgress>;

export const SimplerMeeting = Type.Intersect([
  Type.Omit(Meeting, ["learningContent", "exercises", "story"]),
  Type.Object({
    story: Type.Union([SimplerStory, Type.Null()]),
  }),
]);
export type SimplerMeeting = Static<typeof SimplerMeeting>;

/*
  params for meeting routes, which includes the meeting ID as a string.
*/

export const MeetingParams = Type.Object({
  id: Type.String({ minLength: 1 }),
});
export type MeetingParams = Static<typeof MeetingParams>;

// ---- Daftar meeting (cursor dua arah) ----------------------------------------------

// Tanpa before/after: daftar dibuka di posisi user (meeting berikutnya).
// after=<orderNo>  → 10 meeting sesudahnya, before=<orderNo> → 10 meeting sebelumnya.
export const MeetingListQuery = Type.Object(
  {
    phaseId: Type.Optional(Type.Integer({ minimum: 1 })),
    before: Type.Optional(Type.Integer({ minimum: 0 })),
    after: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);
export type MeetingListQuery = Static<typeof MeetingListQuery>;

export const MeetingProgressStatus = Type.Union([
  Type.Literal("not_started"),
  Type.Literal("in_progress"),
  Type.Literal("completed"),
]);
export type MeetingProgressStatus = Static<typeof MeetingProgressStatus>;

export const MeetingListItem = Type.Object({
  id: Type.String(),
  orderNo: Type.Integer(),
  phase: MeetingPhase,
  title: Type.String(),
  learnType: Type.Union([MeetingLearnType, Type.Null()]),
  newChars: Type.Union([Type.String(), Type.Null()]),
  // Meeting yang disarankan dikerjakan sekarang (sama dengan GET /meetings/next).
  isNext: Type.Boolean(),
  progress: Type.Object({
    status: MeetingProgressStatus,
    startedOn: Type.Union([Type.String({ format: "date" }), Type.Null()]),
    learnDone: Type.Boolean(),
    storyDone: Type.Boolean(),
    exerciseDone: Type.Boolean(),
  }),
});
export type MeetingListItem = Static<typeof MeetingListItem>;

export const MeetingList = Type.Object({
  meetings: Type.Array(MeetingListItem),
  // Kirim sebagai ?before= untuk memuat meeting sebelumnya; null = sudah paling awal.
  prevCursor: Type.Union([Type.Integer(), Type.Null()]),
  // Kirim sebagai ?after= untuk memuat meeting sesudahnya; null = sudah paling akhir.
  nextCursor: Type.Union([Type.Integer(), Type.Null()]),
});
export type MeetingList = Static<typeof MeetingList>;

// Kuota meeting harian (waktu server). Meeting dihitung saat SELESAI (ketiga step beres).
export const MeetingQuota = Type.Object({
  pendingReviews: Type.Integer({ minimum: 0 }), // kartu yang harus dikerjakan dulu
  reviewLoad: Type.Integer({ minimum: 0 }), // kartu berbeda yang sudah direview hari ini
  meetingsDone: Type.Integer({ minimum: 0 }), // meeting yang selesai hari ini
  meetingsMax: Type.Integer({ minimum: 0 }), // kuota hari ini, tergantung reviewLoad
  canStart: Type.Boolean(),
});
export type MeetingQuota = Static<typeof MeetingQuota>;

export const CreateProgressBody = Type.Object({
  userId: Type.String({ minLength: 1 }),
  meetingId: Type.String({ minLength: 1 }),
});
export type CreateProgressBody = Static<typeof CreateProgressBody>;

export const ProgressStep = Type.Union([
  Type.Literal("learn"),
  Type.Literal("story"),
  Type.Literal("exercise"),
]);
export type ProgressStep = Static<typeof ProgressStep>;

export const UpdateProgressBody = Type.Object({
  step: ProgressStep,
});
export type UpdateProgressBody = Static<typeof UpdateProgressBody>;

export const CompleteStepBody = Type.Object({
  userId: Type.String({ minLength: 1 }),
  meetingId: Type.String({ minLength: 1 }),
  step: ProgressStep,
});
export type CompleteStepBody = Static<typeof CompleteStepBody>;
