// import {
//   Type,
//   type FastifyPluginAsyncTypebox,
// } from "@fastify/type-provider-typebox";
// import { createKanjiHandler } from "../../../modules/kanji/kanji.handler.js";
// import { createKanjiService } from "../../../modules/kanji/kanji.service.js";
// import { Kanji, KanjiParams } from "../../../modules/kanji/kanji.schema.js";

// const kanji: FastifyPluginAsyncTypebox = async (app) => {
//   const handler = createKanjiHandler(createKanjiService(app));

//   app.get(
//     "/:kanji_char",
//     {
//       schema: {
//         tags: ["Kanji"],
//         summary: "Get kanji by character",
//         params: KanjiParams,
//         response: { 200: Kanji },
//       },
//     },
//     handler.getByChar,
//   );
// };

// export default kanji;
