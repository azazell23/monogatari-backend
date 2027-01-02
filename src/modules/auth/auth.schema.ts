import { Type, type Static } from "typebox";
import { Profile, User } from "../user/user.schema.js";
import { Subscription } from "../subscription/subscription.schema.js";

// ===== POST /v1/auth/register =====
export const RegisterBody = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 100 }),
    email: Type.String({ format: "email", maxLength: 254 }),
    password: Type.String({ minLength: 8, maxLength: 72 }),
  },
  { additionalProperties: false },
);
export type RegisterBody = Static<typeof RegisterBody>;

// ===== POST /v1/auth/login =====
export const LoginBody = Type.Object(
  {
    email: Type.String({ format: "email" }),
    password: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);
export type LoginBody = Static<typeof LoginBody>;

// ===== Response register & login =====
export const AuthResponse = Type.Object({
  token: Type.String(),
  user: User,
});
export type AuthResponse = Static<typeof AuthResponse>;

// ===== GET /v1/me =====
export const MeResponse = Type.Object({
  ...User.properties,
  profile: Profile,
  subscription: Subscription,
  streak: Type.Integer({ minimum: 0 }), // hari berturut-turut menyelesaikan meeting
});
export type MeResponse = Static<typeof MeResponse>;
