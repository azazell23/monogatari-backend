// import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
// import { createStoryHandler } from "../../../modules/story/story.handler.js";
// import { createStoryService } from "../../../modules/story/story.service.js";
// import { SimplerStory, Story, StoryParams } from "../../../modules/story/story.schema.js";
// import { createWordService } from "../../../modules/word/word.service.js";

// const story: FastifyPluginAsyncTypebox = async (app) => {
//   const wordService = createWordService(app);
//   const handler = createStoryHandler(createStoryService(app, wordService));

//   app.get(
//     "/:id",
//     {
//       config: { public: false },
//       schema: {
//         tags: ["Stories"],
//         summary: "Get a story",
//         params: StoryParams,
//         response: { 200: Story },
//       },
//     },
//     handler.getStoryById,
//   );

//   app.get(
//     "/:id/simpler",
//     {
//       config: { public: false },
//       schema: {
//         tags: ["Stories"],
//         summary: "Get a simplified story",
//         params: StoryParams,
//         response: { 200: SimplerStory },
//       },
//     },
//     handler.getSimplerStoryById,
//   );
// };

// export default story;
