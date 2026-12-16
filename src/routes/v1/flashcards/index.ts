import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createFlashcardHandler } from "../../../modules/flashcard/flashcard.handler.js";
import { createFlashcardService } from "../../../modules/flashcard/flashcard.service.js";
import {
  Flashcard,
  NewFlashcard,
} from "../../../modules/flashcard/flashcard.schema.js";

const flashcards: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createFlashcardHandler(createFlashcardService(app));

  app.post(
    "/",
    {
      schema: {
        body: NewFlashcard,
        response: { 201: Flashcard },
      },
    },
    handler.create,
  );

  app.get(
    "/due",
    {
      schema: {
        response: { 200: Type.Array(Flashcard) },
      },
    },
    handler.getDue,
  );
};

export default flashcards;
