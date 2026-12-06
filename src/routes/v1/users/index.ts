import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import {
  SetProfileBody,
  UserProfile,
} from "../../../modules/user/user.schema.js";
import { createUserService } from "../../../modules/user/user.service.js";
import { createUserHandler } from "../../../modules/user/user.handler.js";

const users: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createUserHandler(createUserService(app));
  app.patch(
    "/profile",
    {
      config: { public: false },
      schema: { body: SetProfileBody, response: { 201: UserProfile } },
    },
    handler.setProfile,
  );
};

export default users;
