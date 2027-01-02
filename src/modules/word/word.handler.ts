import type { FastifyRequest } from "fastify";
import type { WordParams } from "./word.schema.js";
import type { WordService } from "./word.service.js";

export function createWordHandler(service: WordService) {
  return {
    async getById(req: FastifyRequest<{ Params: WordParams }>) {
      return service.getById(req.params);
    },
    async listWords() {
      return service.listWords();
    },
  };
}
