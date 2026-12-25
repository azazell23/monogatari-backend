import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createStoryAdminHandler } from "../../../../modules/story/admin-story.handler.js";
import { createStoryAdminService } from "../../../../modules/story/admin-story.service.js";
import { createWordResolver } from "../../../../modules/word/word.resolver.js";
import {
  CreateStory,
  CreateStoryResult,
} from "../../../../modules/story/admin-story.schema.js";

const story: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createStoryAdminHandler(
    createStoryAdminService(app, createWordResolver(app)),
  );
  app.post(
    "/create",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Buat story baru dari kalimat Jepang (dipecah otomatis jadi token)",
        body: CreateStory,
        response: { 201: CreateStoryResult },
      },
    },
    handler.createStory,
  );
};

export default story;
