import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createFlashcardHandler } from "../../../modules/flashcard/flashcard.handler.js";
import { createFlashcardService } from "../../../modules/flashcard/flashcard.service.js";
import {
  Flashcard,
  FlashcardParams,
  NewFlashcard,
} from "../../../modules/flashcard/flashcard.schema.js";

const flashcards: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createFlashcardHandler(createFlashcardService(app));

  app.post(
    "/",
    {
      schema: {
        tags: ["Flashcards"],
        summary: "Create a flashcard",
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
        tags: ["Flashcards"],
        summary: "Get due flashcards for the current user",
        response: { 200: Type.Array(Flashcard) },
      },
    },
    handler.getDue,
  );

  app.delete(
    "/:id",
    {
      schema: {
        tags: ["Flashcards"],
        summary: "Delete a flashcard",
        params: FlashcardParams,
        response: { 204: Type.Null() },
      },
    },
    handler.delete,
  );
};

export default flashcards;
