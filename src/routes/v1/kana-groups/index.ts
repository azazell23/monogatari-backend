// import {
//   Type,
//   type FastifyPluginAsyncTypebox,
// } from "@fastify/type-provider-typebox";
// import { createKanaHandler } from "../../../modules/kana/kana.handler.js";
// import { createKanaService } from "../../../modules/kana/kana.service.js";
// import { Kana, KanaGroupParams } from "../../../modules/kana/kana.schema.js";

// const kana: FastifyPluginAsyncTypebox = async (app) => {
//   const handler = createKanaHandler(createKanaService(app));

//   app.get(
//     "/:key",
//     {
//       schema: {
//         tags: ["Kana"],
//         summary: "Get kana in a group",
//         params: KanaGroupParams,
//         response: { 200: Type.Array(Kana) },
//       },
//     },
//     handler.getKanaByGroup,
//   );
// };

// export default kana;
