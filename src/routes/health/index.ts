import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { HealthResponse } from "../../modules/health/health.schema.js";

const health: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    "/",
    {
      schema: {
        tags: ["Health"],
        summary: "Check API and database health",
        security: [],
        response: { 200: HealthResponse },
      },
    },
    async () => {
      const { rows } = await app.pg.query<{ time: Date }>(
        "SELECT now() AS time",
      );
      return { status: "ok", db: "ok", time: rows[0]!.time.toISOString() };
    },
  );
};
export default health;
