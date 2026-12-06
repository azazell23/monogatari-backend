import { Type, type Static } from "typebox";

// ===== Bentuk data user yang dikirim ke aplikasi =====
// password_hash sengaja TIDAK ada di sini, supaya tidak pernah ikut terkirim.
export const User = Type.Object({
  id: Type.String({ format: "uuid" }),
  role: Type.Union([Type.Literal("user"), Type.Literal("admin")]),
  name: Type.String(),
  email: Type.String({ format: "email" }),
  createdAt: Type.String({ format: "date-time" }),
});
export type User = Static<typeof User>;

export const Exam = Type.Union([
  Type.Literal("JFT-Basic"),
  Type.Literal("JLPT N4"),
]);
export type Exam = Static<typeof Exam>;

export const DayCode = Type.Union([
  Type.Literal("Sen"),
  Type.Literal("Sel"),
  Type.Literal("Rab"),
  Type.Literal("Kam"),
  Type.Literal("Jum"),
  Type.Literal("Sab"),
  Type.Literal("Min"),
]);
export type DayCode = Static<typeof DayCode>;

export const UserProfile = Type.Object({
  userId: Type.String({ format: "uuid" }),
  exam: Type.Union([Exam, Type.Null()]),
  examDate: Type.Union([Type.String({ format: "date" }), Type.Null()]),
  studyDays: Type.Union([Type.Array(DayCode), Type.Null()]),
  remindAt: Type.Union([
    Type.String({ pattern: "^\\d{2}:\\d{2}(:\\d{2})?$" }),
    Type.Null(),
  ]),
  heardFrom: Type.Union([Type.Array(Type.String()), Type.Null()]),
  helpStage: Type.Union([
    Type.Integer({ minimum: 0, maximum: 2 }),
    Type.Null(),
  ]),
  onboardedAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
  introSeen: Type.Boolean(),
  tutorialSeen: Type.Boolean(),
  simFreeUsed: Type.Boolean(),
  updatedAt: Type.String({ format: "date-time" }),
});
export type UserProfile = Static<typeof UserProfile>;

export const SetProfileBody = Type.Object(
  {
    exam: Type.Optional(Exam),
    examDate: Type.Optional(
      Type.Union([Type.String({ format: "date" }), Type.Null()]),
    ),
    studyDays: Type.Optional(
      Type.Array(DayCode, { minItems: 1, maxItems: 7, uniqueItems: true }),
    ),
    remindAt: Type.Optional(
      Type.Union([Type.String({ pattern: "^\\d{2}:\\d{2}$" }), Type.Null()]),
    ),
    heardFrom: Type.Optional(
      Type.Array(Type.String({ minLength: 1, maxLength: 50 }), {
        maxItems: 10,
      }),
    ),
    helpStage: Type.Optional(
      Type.Union([Type.Integer({ minimum: 0, maximum: 2 }), Type.Null()]),
    ),
  },
  {
    additionalProperties: false,
  },
);
export type SetProfileBody = Static<typeof SetProfileBody>;
