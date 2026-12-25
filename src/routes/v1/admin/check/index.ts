import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";

const check: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/", {}, async (req, reply) => {
    return { status: "ok" };
  });
};

export default check;
