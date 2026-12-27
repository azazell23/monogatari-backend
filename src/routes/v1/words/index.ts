// import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
// import { createWordHandler } from "../../../modules/word/word.handler.js";
// import { createWordService } from "../../../modules/word/word.service.js";
// import { Word, WordParams } from "../../../modules/word/word.schema.js";

// const words: FastifyPluginAsyncTypebox = async (app) => {
//   const handler = createWordHandler(createWordService(app));

//   app.get(
//     "/:word_id",
//     {
//       config: { public: false },
//       schema: {
//         tags: ["Words"],
//         summary: "Get a word by ID",
//         params: WordParams,
//         response: { 200: Word },
//       },
//     },
//     handler.getById,
//   );
// };

// export default words;
