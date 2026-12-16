import type { FastifyRequest } from "fastify";
import type { StoryParams } from "./story.schema.js";
import type { StoryService } from "./story.service.js";

export function createStoryHandler(service: StoryService) {
  return {
    async getStoryById(req: FastifyRequest<{ Params: StoryParams }>) {
      return service.getStoryById(req.params);
    },
    async getSimplerStoryById(req: FastifyRequest<{ Params: StoryParams }>) {
      return service.getSimplerStoryById(req.params);
    },
  };
}
