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

// Ringkasan status premium (dipakai di /me, /sync, dll.)
export const PremiumStatus = Type.Object({
  active: Type.Boolean(),
  planCode: Type.Union([Type.String(), Type.Null()]),
  endAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
});
export type PremiumStatus = Static<typeof PremiumStatus>;
