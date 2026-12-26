import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import Type from "typebox";
import { createKanjiAdminService } from "../../../../modules/kanji/admin-kanji.service.js";
import { createMeetingAdminHandler } from "../../../../modules/meeting/admin-meeting.handler.js";
import {
  AdminMeetingDetail,
  AdminMeetingInfo,
  CreateMeetingBody,
  CreateMeetingResult,
  MeetingIdParams,
  PublishBlocker,
  PublishCheck,
  UpdateMeetingBody,
} from "../../../../modules/meeting/admin-meeting.schema.js";
import { createMeetingAdminService } from "../../../../modules/meeting/admin-meeting.service.js";
import { createQuestionAdminService } from "../../../../modules/question/admin-question.service.js";
import { createStoryAdminService } from "../../../../modules/story/admin-story.service.js";
import { createWordResolver } from "../../../../modules/word/word.resolver.js";

const PublishConflict = Type.Object({
  statusCode: Type.Integer(),
  error: Type.String(),
  message: Type.String(),
  blockers: Type.Optional(Type.Array(PublishBlocker)),
});

const meeting: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createMeetingAdminHandler(
    createMeetingAdminService(app, {
      story: createStoryAdminService(app, createWordResolver(app)),
      kanji: createKanjiAdminService(app),
      question: createQuestionAdminService(app),
    }),
  );

  app.post(
    "/create",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Pre-generate meeting kanji: meeting draft + story + kanji + latihan kanji",
        body: CreateMeetingBody,
        response: { 201: CreateMeetingResult },
      },
    },
    handler.createMeeting,
  );

  app.get(
    "/:id",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Isi meeting untuk form admin (kanji atau kana sesuai learn_type) + cek publish",
        params: MeetingIdParams,
        response: { 200: AdminMeetingDetail },
      },
    },
    handler.getMeeting,
  );

  app.patch(
    "/:id",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Ubah urutan atau phase meeting (judul diisi sistem dari kanjinya)",
        params: MeetingIdParams,
        body: UpdateMeetingBody,
        response: { 200: AdminMeetingInfo },
      },
    },
    handler.updateMeeting,
  );

  app.get(
    "/:id/publish-check",
    {
      schema: {
        tags: ["Admin"],
        summary: "Daftar hal yang masih menghalangi publish",
        params: MeetingIdParams,
        response: { 200: PublishCheck },
      },
    },
    handler.checkPublish,
  );

  app.post(
    "/:id/publish",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Ubah status jadi published (409 + daftar blocker kalau belum lengkap)",
        params: MeetingIdParams,
        response: { 200: AdminMeetingInfo, 409: PublishConflict },
      },
    },
    handler.publishMeeting,
  );

  app.delete(
    "/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Hapus meeting draft beserta story dan latihannya",
        params: MeetingIdParams,
        response: { 204: Type.Null() },
      },
    },
    handler.deleteMeeting,
  );
};

export default meeting;
