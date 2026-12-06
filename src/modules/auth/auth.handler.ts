import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthService } from "./auth.service.js";
import type { LoginBody, RegisterBody } from "./auth.schema.js";

export function createAuthHandler(service: AuthService) {
  return {
    // POST /v1/auth/register
    async register(
      req: FastifyRequest<{ Body: RegisterBody }>,
      reply: FastifyReply,
    ) {
      const user = await service.register(req.body);
      const token = service.createToken(user);
      return reply.code(201).send({ token, user });
    },

    // POST /v1/auth/login
    async login(req: FastifyRequest<{ Body: LoginBody }>) {
      const user = await service.login(req.body);
      const token = service.createToken(user);
      return { token, user };
    },

    async me(req: FastifyRequest) {
      const userId = req.user.sub;
      const user = await service.me(userId);
      return user;
    },
  };
}
