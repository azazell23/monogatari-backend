import type { FastifyInstance } from "fastify";

// Berlaku untuk SEMUA route di /v1/** (karena cascadeHooks: true)
export default async function (app: FastifyInstance) {
  app.addHook("onRequest", async (req) => {
    if (req.routeOptions.config.public) return; // route publik dilewati
    await app.authenticate(req);
  });
}
