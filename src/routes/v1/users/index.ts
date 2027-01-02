import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import {
  SetProfileBody,
  UserProfile,
} from "../../../modules/user/user.schema.js";
import { createUserService } from "../../../modules/user/user.service.js";
import { createUserHandler } from "../../../modules/user/user.handler.js";
import { UserStats } from "../../../modules/stats/stats.schema.js";
import { createStatsService } from "../../../modules/stats/stats.service.js";
import { createStatsHandler } from "../../../modules/stats/stats.handler.js";

const users: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createUserHandler(createUserService(app));
  const statsHandler = createStatsHandler(createStatsService(app));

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

  app.get(
    "/stats",
    {
      config: { public: false },
      schema: {
        tags: ["Users"],
        summary:
          "Statistik profil: minggu ini, kondisi kartu, status huruf, kosakata",
        description:
          "Minggu = Senin-Minggu, batas hari memakai waktu server. Huruf yang tidak ada di characters = belum " +
          "dipelajari; cocokkan dengan GET /kana dan GET /kanji. seenWordIds dicocokkan dengan GET /words.",
        response: { 200: UserStats },
      },
    },
    statsHandler.getUserStats,
  );
};

export default users;
