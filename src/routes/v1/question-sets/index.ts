import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createKanaHandler } from "../../../modules/kana/kana.handler.js";
import { createKanaService } from "../../../modules/kana/kana.service.js";
import { Kana, KanaGroupParams } from "../../../modules/kana/kana.schema.js";
import {
  QuestionSet,
  QuestionSetParams,
} from "../../../modules/question/question.schema.js";
import { createQuestionHandler } from "../../../modules/question/question.handler.js";
import { createQuestionService } from "../../../modules/question/question.service.js";

const question: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createQuestionHandler(createQuestionService(app));
  // app.get(
  //   "/:set_id",
  //   {
  //     config: { public: false },
  //     schema: {
  //       tags: ["Question sets"],
  //       summary: "Get a question set",
  //       params: QuestionSetParams,
  //       response: { 200: QuestionSet },
  //     },
  //   },
  //   handler.getQuestionBySetId,
  // );
};

export default question;
