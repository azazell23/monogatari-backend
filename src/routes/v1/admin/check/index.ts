import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";

const check: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/", { schema: { tags: ["Admin"] } }, async (req, reply) => {
    return { status: "ok" };
  });
};

export default check;
