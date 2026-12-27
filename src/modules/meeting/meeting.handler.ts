import type { FastifyRequest } from "fastify";
import type { MeetingListQuery, MeetingParams } from "./meeting.schema.js";
import type { MeetingService } from "./meeting.service.js";

export function createMeetingHandler(service: MeetingService) {
  return {
    async listMeetings(req: FastifyRequest<{ Querystring: MeetingListQuery }>) {
      return service.listMeetings(req.user.sub, req.query);
    },
    async getMeetingById(req: FastifyRequest<{ Params: MeetingParams }>) {
      return service.getMeetingById(req.params, req.user.sub);
    },
    async createProgress(req: FastifyRequest<{ Params: MeetingParams }>) {
      return service.createProgress({
        userId: req.user.sub,
        meetingId: req.params.id,
      });
    },
    async completeStep(
      req: FastifyRequest<{
        Body: {
          step: "learn" | "story" | "exercise";
        };
        Params: MeetingParams;
      }>,
    ) {
      return service.completeStep({
        userId: req.user.sub,
        meetingId: req.params.id,
        step: req.body.step,
      });
    },
    async getQuota(req: FastifyRequest) {
      return service.getQuota(req.user.sub);
    },
    async getNextMeeting(req: FastifyRequest) {
      return service.getNextMeeting(req.user.sub);
    },
  };
}
