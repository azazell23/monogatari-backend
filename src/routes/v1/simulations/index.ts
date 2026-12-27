import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createFlashcardService } from "../../../modules/flashcard/flashcard.service.js";
import { createSimulationHandler } from "../../../modules/simulation/simulation.handler.js";
import { createSimulationService } from "../../../modules/simulation/simulation.service.js";
import {
  AttemptExpiredError,
  AttemptParams,
  AttemptQuestionParams,
  AttemptResult,
  AttemptSectionParams,
  AttemptState,
  SaveAnswerBody,
  SimulationList,
  SimulationListQuery,
  SimulationSetParams,
  StartAttemptBody,
} from "../../../modules/simulation/simulation.schema.js";

const simulations: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createSimulationHandler(
    createSimulationService(app, { flashcard: createFlashcardService(app) }),
  );
  const tags = ["Simulations"];

  app.get(
    "/",
    {
      schema: {
        tags,
        summary:
          "Daftar simulasi yang dipublish dan boleh tidaknya user mulai tes (10 per pemuatan)",
        description:
          "Tanpa before/after: dibuka di simulasi pertama yang belum pernah diselesaikan. " +
          "prevCursor → ?before=, nextCursor → ?after=.",
        querystring: SimulationListQuery,
        response: { 200: SimulationList },
      },
    },
    handler.list,
  );

  app.get(
    "/attempts/active",
    {
      schema: {
        tags,
        summary:
          "Tes yang sedang berjalan (untuk lanjut setelah keluar/refresh)",
        description:
          "404 NO_ACTIVE_ATTEMPT kalau tidak ada. 409 ATTEMPT_EXPIRED (dengan attemptId) kalau waktunya habis: " +
          "panggil POST /attempts/:attemptId/finish.",
        response: { 200: AttemptState, 409: AttemptExpiredError },
      },
    },
    handler.getActive,
  );

  app.post(
    "/:setId/attempts",
    {
      schema: {
        tags,
        summary: "Mulai tes simulasi",
        description:
          "201 tes baru, 200 kalau clientId yang sama dikirim ulang. Satu simulasi per hari (waktu server). " +
          "402 TICKET_REQUIRED, 409 ATTEMPT_IN_PROGRESS / DAILY_LIMIT.",
        params: SimulationSetParams,
        body: StartAttemptBody,
        response: { 200: AttemptState, 201: AttemptState },
      },
    },
    handler.start,
  );

  app.patch(
    "/attempts/:attemptId/answers/:questionId",
    {
      schema: {
        tags,
        summary:
          "Simpan atau ganti satu jawaban (hasil benar/salah tidak dikirim)",
        params: AttemptQuestionParams,
        body: SaveAnswerBody,
        response: { 204: Type.Null() },
      },
    },
    handler.saveAnswer,
  );

  app.post(
    "/attempts/:attemptId/sections/:sectionId/finish",
    {
      schema: {
        tags,
        summary:
          "Kunci bagian yang sedang aktif dan ambil soal bagian berikutnya",
        params: AttemptSectionParams,
        response: { 200: AttemptState },
      },
    },
    handler.finishSection,
  );

  app.post(
    "/attempts/:attemptId/finish",
    {
      schema: {
        tags,
        summary:
          "Selesaikan tes, hitung skor, dan buat kartu dari soal salah (Premium)",
        params: AttemptParams,
        response: { 200: AttemptResult },
      },
    },
    handler.finish,
  );

  app.get(
    "/attempts/:attemptId/result",
    {
      schema: {
        tags,
        summary: "Hasil tes beserta kunci jawaban dan pembahasan",
        params: AttemptParams,
        response: { 200: AttemptResult },
      },
    },
    handler.getResult,
  );
};

export default simulations;
