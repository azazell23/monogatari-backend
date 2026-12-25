import type { FastifyRequest } from "fastify";
import type { UpdateWordBody, WordIdParams } from "./admin-word.schema.js";
import type { WordAdminService } from "./admin-word.service.js";

export function createWordAdminHandler(service: WordAdminService) {
  return {
    async updateWord(
      req: FastifyRequest<{ Params: WordIdParams; Body: UpdateWordBody }>,
    ) {
      return service.update(req.params.id, req.body);
    },
  };
}
