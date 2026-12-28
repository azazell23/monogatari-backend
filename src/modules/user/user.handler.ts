import type { FastifyRequest } from "fastify";
import type { UserService } from "./user.service.js";
import type { SetProfileBody } from "./user.schema.js";

export function createUserHandler(service: UserService) {
  return {
    // PATCH /v1/users/set-profile
    async setProfile(req: FastifyRequest<{ Body: SetProfileBody }>) {
      return service.setProfile(req.user.sub, req.body);
    },
  };
}
