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
