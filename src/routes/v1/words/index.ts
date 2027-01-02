import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createWordHandler } from "../../../modules/word/word.handler.js";
import { createWordService } from "../../../modules/word/word.service.js";
import { WordList } from "../../../modules/word/word.schema.js";

const words: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createWordHandler(createWordService(app));

  app.get(
    "/",
    {
      config: { public: false },
      schema: {
        tags: ["Words"],
        summary: "Kosakata dari cerita meeting published",
        response: { 200: WordList },
      },
    },
    handler.listWords,
  );
};

export default words;
