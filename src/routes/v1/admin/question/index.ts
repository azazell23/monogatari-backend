import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { createQuestionAdminHandler } from "../../../../modules/question/admin-question.handler.js";
import {
  AdminQuestionSet,
  GenerateSetBody,
  QuestionSetIdParams,
  ReplaceQuestionsBody,
} from "../../../../modules/question/admin-question.schema.js";
import { createQuestionAdminService } from "../../../../modules/question/admin-question.service.js";

const questionSet: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createQuestionAdminHandler(createQuestionAdminService(app));

  app.post(
    "/generate-kanji",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Buat latihan kanji ex_<meeting>_c dari kanji meeting (soal bacaan, pengecoh diisi admin)",
        body: GenerateSetBody,
        response: { 201: AdminQuestionSet },
      },
    },
    handler.generateKanji,
  );

  app.post(
    "/generate-story",
    {
      schema: {
        tags: ["Admin"],
        summary: "Buat latihan setelah story ex_<meeting>_as (kosong)",
        body: GenerateSetBody,
        response: { 201: AdminQuestionSet },
      },
    },
    handler.generateStory,
  );

  app.get(
    "/:setId",
    {
      schema: {
        tags: ["Admin"],
        summary: "Isi question set untuk ditampilkan di form admin",
        params: QuestionSetIdParams,
        response: { 200: AdminQuestionSet },
      },
    },
    handler.getSet,
  );

  app.put(
    "/:setId/questions",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Simpan seluruh soal di set: ubah (ada id), tambah (tanpa id), hapus (tidak dikirim)",
        params: QuestionSetIdParams,
        body: ReplaceQuestionsBody,
        response: { 200: AdminQuestionSet },
      },
    },
    handler.replaceQuestions,
  );
};

export default questionSet;
