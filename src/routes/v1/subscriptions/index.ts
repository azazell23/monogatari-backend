import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createSubscriptionHandler } from "../../../modules/subscription/subscription.handler.js";
import {
  Plan,
  Subscription,
} from "../../../modules/subscription/subscription.schema.js";
import { createSubscriptionService } from "../../../modules/subscription/subscription.service.js";

const subscriptions: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createSubscriptionHandler(createSubscriptionService(app));

  app.get(
    "/plans",
    {
      config: { public: true },
      schema: {
        tags: ["Subscriptions"],
        summary: "Get available subscription plans",
        response: { 200: Type.Array(Plan) },
      },
    },
    handler.getPlans,
  );

  app.post(
    "/claim-trial",
    {
      schema: {
        tags: ["Subscriptions"],
        summary: "Claim the trial plan for the current user",
        response: { 200: Subscription },
      },
    },
    handler.claimTrial,
  );

  app.get(
    "/premium-status",
    {
      schema: {
        tags: ["Subscriptions"],
        summary: "Get the premium status of the current user",
        response: { 200: Subscription },
      },
    },
    handler.getSubscription,
  );
};

export default subscriptions;
