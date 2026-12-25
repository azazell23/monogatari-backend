import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  CreateMeetingBody,
  MeetingIdParams,
  UpdateMeetingBody,
} from "./admin-meeting.schema.js";
import type { MeetingAdminService } from "./admin-meeting.service.js";

export function createMeetingAdminHandler(service: MeetingAdminService) {
  return {
    async createMeeting(
      req: FastifyRequest<{ Body: CreateMeetingBody }>,
      reply: FastifyReply,
    ) {
      return reply.code(201).send(await service.create(req.body));
    },
    async getMeeting(req: FastifyRequest<{ Params: MeetingIdParams }>) {
      return service.detail(req.params.id);
    },
    async updateMeeting(
      req: FastifyRequest<{ Params: MeetingIdParams; Body: UpdateMeetingBody }>,
    ) {
      return service.update(req.params.id, req.body);
    },
    async checkPublish(req: FastifyRequest<{ Params: MeetingIdParams }>) {
      return service.checkPublish(req.params.id);
    },
    async publishMeeting(
      req: FastifyRequest<{ Params: MeetingIdParams }>,
      reply: FastifyReply,
    ) {
      const { meeting, check } = await service.publish(req.params.id);
      if (!check.canPublish) {
        return reply.code(409).send({
          statusCode: 409,
          error: "Conflict",
          message: "Meeting belum bisa dipublish",
          blockers: check.blockers,
        });
      }
      return meeting;
    },
    async deleteMeeting(
      req: FastifyRequest<{ Params: MeetingIdParams }>,
      reply: FastifyReply,
    ) {
      await service.remove(req.params.id);
      return reply.code(204).send();
    },
  };
}
