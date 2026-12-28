import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createAuthService } from "../../../modules/auth/auth.service.js";
import { createAuthHandler } from "../../../modules/auth/auth.handler.js";
import {
  AuthResponse,
  LoginBody,
  MeResponse,
  RegisterBody,
} from "../../../modules/auth/auth.schema.js";
import { createSubscriptionService } from "../../../modules/subscription/subscription.service.js";
import { createUserService } from "../../../modules/user/user.service.js";

const auth: FastifyPluginAsyncTypebox = async (app) => {
  const subscriptions = createSubscriptionService(app);
  const users = createUserService(app);
  const handler = createAuthHandler(
    createAuthService(app, subscriptions, users),
  );

  // POST /v1/auth/register  (publik)
  app.post(
    "/register",
    {
      config: { public: true },
      schema: {
        tags: ["Auth"],
        summary: "Register a user",
        security: [],
        body: RegisterBody,
        response: { 201: AuthResponse },
      },
    },
    handler.register,
  );

  // POST /v1/auth/login  (publik)
  app.post(
    "/login",
    {
      config: { public: true },
      schema: {
        tags: ["Auth"],
        summary: "Log in",
        security: [],
        body: LoginBody,
        response: { 200: AuthResponse },
      },
    },
    handler.login,
  );

  app.get(
    "/me",
    {
      config: { public: false },
      schema: {
        tags: ["Auth"],
        summary: "Get the current user",
        response: { 200: MeResponse },
      },
    },
    handler.me,
  );
};
export default auth;
