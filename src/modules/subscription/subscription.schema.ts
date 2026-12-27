import { Type, type Static } from "typebox";

// Status langganan, sama dengan CHECK di tabel subscriptions
export const SubscriptionStatus = Type.Union([
  Type.Literal("active"),
  Type.Literal("expired"),
  Type.Literal("cancelled"),
]);
export type SubscriptionStatus = Static<typeof SubscriptionStatus>;

// Satu baris langganan dalam bentuk API (camelCase, tanggal berupa teks)
export const Subscription = Type.Object({
  id: Type.String(),
  planCode: Type.String(),
  status: SubscriptionStatus,
  startAt: Type.String({ format: "date-time" }),
  endAt: Type.String({ format: "date-time" }),
});
export type Subscription = Static<typeof Subscription>;

export const Plan = Type.Object({
  code: Type.String(),
  name: Type.String(),
  price: Type.Integer(),
  durationDays: Type.Integer(),
  isActive: Type.Boolean(),
});
export type Plan = Static<typeof Plan>;
