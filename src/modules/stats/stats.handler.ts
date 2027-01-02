import type { FastifyRequest } from "fastify";
import type { StatsService } from "./stats.service.js";

export function createStatsHandler(service: StatsService) {
  return {
    async getUserStats(req: FastifyRequest) {
      return service.getUserStats(req.user.sub);
    },
  };
}
