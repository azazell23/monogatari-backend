import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createAuthService } from "../../../modules/auth/auth.service.js";
import { createAuthHandler } from "../../../modules/auth/auth.handler.js";
import {
  AuthResponse,
  LoginBody,
  MeResponse,
  RegisterBody,
} from "../../../modules/auth/auth.schema.js";
import { User } from "../../../modules/user/user.schema.js";
import { createSubscriptionService } from "../../../modules/subscription/subscription.service.js";

const auth: FastifyPluginAsyncTypebox = async (app) => {
  const subscriptions = createSubscriptionService(app);
  const handler = createAuthHandler(createAuthService(app, subscriptions));

  // POST /v1/auth/register  (publik)
  app.post(
    "/register",
    {
      config: { public: true },
      schema: { body: RegisterBody, response: { 201: AuthResponse } },
    },
    handler.register,
  );

  // POST /v1/auth/login  (publik)
  app.post(
    "/login",
    {
      config: { public: true },
      schema: { body: LoginBody, response: { 200: AuthResponse } },
    },
    handler.login,
  );

  app.get(
    "/me",
    {
      config: { public: false },
      schema: { response: { 200: MeResponse } },
    },
    handler.me,
  );
};
export default auth;
