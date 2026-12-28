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
    "/set-profile",
    {
      config: { public: false },
      schema: {
        tags: ["Users"],
        summary: "Update the current user's profile",
        body: SetProfileBody,
        response: { 200: UserProfile },
      },
    },
    handler.setProfile,
  );
};

export default users;
