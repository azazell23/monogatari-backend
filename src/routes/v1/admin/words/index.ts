import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createWordAdminHandler } from "../../../../modules/word/admin-word.handler.js";
import {
  AdminWord,
  UpdateWordBody,
  WordIdParams,
} from "../../../../modules/word/admin-word.schema.js";
import { createWordAdminService } from "../../../../modules/word/admin-word.service.js";

const word: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createWordAdminHandler(createWordAdminService(app));

  app.patch(
    "/:id",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Ubah arti/catatan kata sekaligus verifikasi (meaning_source = human). Body {} = verifikasi saja",
        params: WordIdParams,
        body: UpdateWordBody,
        response: { 200: AdminWord },
      },
    },
    handler.updateWord,
  );
};

export default word;
