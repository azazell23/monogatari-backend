import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createFlashcardService } from "../../../modules/flashcard/flashcard.service.js";
import { createKanaService } from "../../../modules/kana/kana.service.js";
import { createKanjiService } from "../../../modules/kanji/kanji.service.js";
import { createMeetingHandler } from "../../../modules/meeting/meeting.handler.js";
import { createMeetingService } from "../../../modules/meeting/meeting.service.js";
import {
  MeetingList,
  MeetingListQuery,
  MeetingParams,
  MeetingProgress,
  MeetingQuota,
  MeetingWithProgress,
  SimplerMeeting,
  UpdateProgressBody,
} from "../../../modules/meeting/meeting.schema.js";
import { createQuestionService } from "../../../modules/question/question.service.js";
import { createStoryService } from "../../../modules/story/story.service.js";
import { createWordService } from "../../../modules/word/word.service.js";

const meetings: FastifyPluginAsyncTypebox = async (app) => {
  const wordService = createWordService(app);
  const handler = createMeetingHandler(
    createMeetingService(app, {
      kana: createKanaService(app),
      kanji: createKanjiService(app),
      story: createStoryService(app, wordService),
      question: createQuestionService(app),
      flashcard: createFlashcardService(app),
    }),
  );

  app.get(
    "/",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary:
          "Daftar meeting dengan status progress user (10 per pemuatan, cursor dua arah)",
        description:
          "Tanpa before/after: dibuka di meeting berikutnya. prevCursor → ?before=, nextCursor → ?after=. " +
          "phaseId opsional untuk filter per phase.",
        querystring: MeetingListQuery,
        response: { 200: MeetingList },
      },
    },
    handler.listMeetings,
  );

  app.get(
    "/quota",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary:
          "Kuota meeting hari ini (ulangan harus beres, kuota tergantung beban review)",
        response: { 200: MeetingQuota },
      },
    },
    handler.getQuota,
  );

  app.get(
    "/:id",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary: "Get a meeting and the user's progress",
        params: MeetingParams,
        response: { 200: MeetingWithProgress },
      },
    },
    handler.getMeetingById,
  );

  app.post(
    "/progress/:id",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary: "Start a meeting and return it with the user's progress",
        params: MeetingParams,
        response: { 200: MeetingWithProgress },
      },
    },
    handler.createProgress,
  );

  app.patch(
    "/progress/:id/complete-step",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary: "Complete a meeting step",
        params: MeetingParams,
        body: UpdateProgressBody,
        response: { 200: MeetingProgress },
      },
    },
    handler.completeStep,
  );

  app.get(
    "/next",
    {
      config: { public: false },
      schema: {
        tags: ["Meetings"],
        summary: "Get the next available meeting",
        response: { 200: SimplerMeeting },
      },
    },
    handler.getNextMeeting,
  );
};

export default meetings;
