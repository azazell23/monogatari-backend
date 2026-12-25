import type { FastifyReply, FastifyRequest } from "fastify";
import type { CreateStory } from "./admin-story.schema.js";
import type { StoryAdminService } from "./admin-story.service.js";

export function createStoryAdminHandler(service: StoryAdminService) {
  return {
    async createStory(
      req: FastifyRequest<{ Body: CreateStory }>,
      reply: FastifyReply,
    ) {
      const result = await service.createStory(req.body);
      return reply.code(201).send(result);
    },
  };
}
