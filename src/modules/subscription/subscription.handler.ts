import type { FastifyRequest } from "fastify";
import type { SubscriptionService } from "./subscription.service.js";

export function createSubscriptionHandler(service: SubscriptionService) {
  return {
    async getPlans() {
      return service.getPlans();
    },

    async claimTrial(req: FastifyRequest) {
      return service.claimTrial(req.user.sub);
    },

    async getSubscription(req: FastifyRequest) {
      return service.getSubscription(req.user.sub);
    },
  };
}
