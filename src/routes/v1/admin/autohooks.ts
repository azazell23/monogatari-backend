import type { FastifyInstance } from "fastify";

export default async function (app: FastifyInstance) {
  app.addHook("onRequest", async (req) => {
    await app.requireAdmin(req);
  });
}
