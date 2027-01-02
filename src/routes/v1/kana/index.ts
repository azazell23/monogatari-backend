import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createKanaHandler } from "../../../modules/kana/kana.handler.js";
import { createKanaService } from "../../../modules/kana/kana.service.js";
import { KanaList } from "../../../modules/kana/kana.schema.js";

const kana: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createKanaHandler(createKanaService(app));

  app.get(
    "/",
    {
      config: { public: false },
      schema: {
        tags: ["Kana"],
        summary: "Semua kana (hiragana & katakana) per baris あかさたな",
        response: { 200: KanaList },
      },
    },
    handler.listKana,
  );
};

export default kana;
