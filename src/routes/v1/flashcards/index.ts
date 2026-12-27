import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { createFlashcardHandler } from "../../../modules/flashcard/flashcard.handler.js";
import { createFlashcardService } from "../../../modules/flashcard/flashcard.service.js";
import {
  Flashcard,
  FlashcardParams,
  FlashcardReviewResult,
  NewFlashcard,
  ReviewFlashcard,
} from "../../../modules/flashcard/flashcard.schema.js";

const flashcards: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createFlashcardHandler(createFlashcardService(app));

  app.post(
    "/",
    {
      schema: {
        tags: ["Flashcards"],
        summary:
          "Tambah flashcard dari satu soal (meeting harus sudah dipublish)",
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

  app.post(
    "/:id/review",
    {
      schema: {
        tags: ["Flashcards"],
        summary:
          "Catat hasil review; rating FSRS dihitung backend dari jawaban",
        description:
          "Salah → 1 Again. Benar + hint atau > 10 dtk → 2 Hard. Benar < 5 dtk tanpa hint → 4 Easy. " +
          "Benar lainnya → 3 Good. Kiriman ulang dengan clientId yang sama tidak dihitung lagi.",
        params: FlashcardParams,
        body: ReviewFlashcard,
        response: { 200: FlashcardReviewResult },
      },
    },
    handler.review,
  );

  // app.delete(
  //   "/:id",
  //   {
  //     schema: {
  //       tags: ["Flashcards"],
  //       summary: "Delete a flashcard",
  //       params: FlashcardParams,
  //       response: { 204: Type.Null() },
  //     },
  //   },
  //   handler.delete,
  // );
};

export default flashcards;
