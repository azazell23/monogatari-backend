import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  GenerateSetBody,
  QuestionSetIdParams,
  ReplaceQuestionsBody,
} from "./admin-question.schema.js";
import type { QuestionAdminService } from "./admin-question.service.js";

export function createQuestionAdminHandler(service: QuestionAdminService) {
  return {
    async generateKanji(
      req: FastifyRequest<{ Body: GenerateSetBody }>,
      reply: FastifyReply,
    ) {
      return reply
        .code(201)
        .send(await service.generateKanji(req.body.meetingId));
    },
    async generateStory(
      req: FastifyRequest<{ Body: GenerateSetBody }>,
      reply: FastifyReply,
    ) {
      return reply
        .code(201)
        .send(await service.generateStory(req.body.meetingId));
    },
    async getSet(req: FastifyRequest<{ Params: QuestionSetIdParams }>) {
      return service.getSet(req.params.setId);
    },
    async replaceQuestions(
      req: FastifyRequest<{
        Params: QuestionSetIdParams;
        Body: ReplaceQuestionsBody;
      }>,
    ) {
      return service.replaceQuestions(req.params.setId, req.body.questions);
    },
  };
}
