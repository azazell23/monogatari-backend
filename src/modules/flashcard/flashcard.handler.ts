import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  FlashcardParams,
  NewFlashcard,
  ReviewFlashcard,
} from "./flashcard.schema.js";
import type { FlashcardService } from "./flashcard.service.js";

export function createFlashcardHandler(service: FlashcardService) {
  return {
    async create(
      req: FastifyRequest<{ Body: NewFlashcard }>,
      reply: FastifyReply,
    ) {
      const card = await service.create(req.user.sub, req.body.questionId);
      return reply.code(201).send(card);
    },

    async review(
      req: FastifyRequest<{ Params: FlashcardParams; Body: ReviewFlashcard }>,
    ) {
      return service.review(req.user.sub, req.params.id, req.body);
    },

    async getDue(req: FastifyRequest) {
      return service.getDue(req.user.sub);
    },

    async delete(
      req: FastifyRequest<{ Params: FlashcardParams }>,
      reply: FastifyReply,
    ) {
      await service.delete(req.user.sub, req.params.id);
      return reply.code(204).send();
    },
  };
}
