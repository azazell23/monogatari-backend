import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  AttemptParams,
  AttemptQuestionParams,
  AttemptSectionParams,
  SaveAnswerBody,
  SimulationListQuery,
  SimulationSetParams,
  StartAttemptBody,
} from "./simulation.schema.js";
import type { SimulationService } from "./simulation.service.js";

export function createSimulationHandler(service: SimulationService) {
  return {
    async list(req: FastifyRequest<{ Querystring: SimulationListQuery }>) {
      return service.list(req.user.sub, req.query);
    },

    async start(
      req: FastifyRequest<{
        Params: SimulationSetParams;
        Body: StartAttemptBody;
      }>,
      reply: FastifyReply,
    ) {
      const { created, state } = await service.start(
        req.user.sub,
        req.params.setId,
        req.body.clientId,
      );
      return reply.code(created ? 201 : 200).send(state);
    },

    async getActive(req: FastifyRequest, reply: FastifyReply) {
      const result = await service.getActive(req.user.sub);
      if ("expiredAttemptId" in result) {
        return reply.code(409).send({
          statusCode: 409,
          code: "ATTEMPT_EXPIRED",
          error: "Conflict",
          message: "Waktu tes sudah habis, selesaikan tes untuk melihat hasil",
          attemptId: result.expiredAttemptId,
        });
      }
      return result;
    },

    async saveAnswer(
      req: FastifyRequest<{
        Params: AttemptQuestionParams;
        Body: SaveAnswerBody;
      }>,
      reply: FastifyReply,
    ) {
      await service.saveAnswer(
        req.user.sub,
        req.params.attemptId,
        req.params.questionId,
        req.body,
      );
      return reply.code(204).send();
    },

    async finishSection(req: FastifyRequest<{ Params: AttemptSectionParams }>) {
      return service.finishSection(
        req.user.sub,
        req.params.attemptId,
        req.params.sectionId,
      );
    },

    async finish(req: FastifyRequest<{ Params: AttemptParams }>) {
      return service.finish(req.user.sub, req.params.attemptId);
    },

    async getResult(req: FastifyRequest<{ Params: AttemptParams }>) {
      return service.getResult(req.user.sub, req.params.attemptId);
    },
  };
}
