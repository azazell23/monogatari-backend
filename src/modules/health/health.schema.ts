import { Type, type Static } from "typebox";

export const HealthResponse = Type.Object({
  status: Type.String(),
  db: Type.String(),
  time: Type.String(),
});
export type HealthResponse = Static<typeof HealthResponse>;
