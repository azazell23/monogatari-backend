import type { FastifyRequest } from "fastify";
import type { QuestionService } from "./question.service.js";
import type { QuestionSetParams } from "./question.schema.js";

export function createQuestionHandler(service: QuestionService) {
  return {
    async getQuestionBySetId(
      req: FastifyRequest<{ Params: QuestionSetParams }>,
    ) {
      const { set_id } = req.params;
      const questionSet = await service.getQuestionBySetId({ set_id });
      return questionSet;
    },
  };
}
