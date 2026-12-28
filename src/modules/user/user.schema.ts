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

export const StudyTime = Type.Union([
  Type.Literal("pagi"),
  Type.Literal("siang"),
  Type.Literal("sore"),
  Type.Literal("malam"),
]);
export type StudyTime = Static<typeof StudyTime>;

export const Profile = Type.Object({
  examDate: Type.Union([Type.String({ format: "date" }), Type.Null()]),
  studyTime: Type.Union([StudyTime, Type.Null()]),
  heardFrom: Type.Union([Type.Array(Type.String()), Type.Null()]),
  lpkSource: Type.Union([Type.String(), Type.Null()]),
  onboardedAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
  introSeen: Type.Boolean(),
  tutorialSeen: Type.Boolean(),
  updatedAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
});
export type Profile = Static<typeof Profile>;

export const UserProfile = Type.Object({
  userId: Type.String({ format: "uuid" }),
  ...Profile.properties,
});
export type UserProfile = Static<typeof UserProfile>;

export const SetProfileBody = Type.Object(
  {
    examDate: Type.Optional(
      Type.Union([Type.String({ format: "date" }), Type.Null()]),
    ),
    studyTime: Type.Optional(Type.Union([StudyTime, Type.Null()])),
    heardFrom: Type.Optional(
      Type.Union([
        Type.Array(Type.String({ minLength: 1, maxLength: 100 }), {
          maxItems: 20,
        }),
        Type.Null(),
      ]),
    ),
    lpkSource: Type.Optional(
      Type.Union([Type.String({ minLength: 1, maxLength: 255 }), Type.Null()]),
    ),
    onboardedAt: Type.Optional(
      Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
    ),
    introSeen: Type.Optional(Type.Boolean()),
    tutorialSeen: Type.Optional(Type.Boolean()),
  },
  {
    additionalProperties: false,
  },
);
export type SetProfileBody = Static<typeof SetProfileBody>;
