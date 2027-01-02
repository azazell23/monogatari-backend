import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createKanjiHandler } from "../../../modules/kanji/kanji.handler.js";
import { createKanjiService } from "../../../modules/kanji/kanji.service.js";
import { KanjiList } from "../../../modules/kanji/kanji.schema.js";

const kanji: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createKanjiHandler(createKanjiService(app));

  app.get(
    "/",
    {
      config: { public: false },
      schema: {
        tags: ["Kanji"],
        summary: "Kanji yang diajarkan di meeting published",
        response: { 200: KanjiList },
      },
    },
    handler.listKanji,
  );
};

export default kanji;
