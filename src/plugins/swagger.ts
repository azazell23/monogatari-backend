import fp from "fastify-plugin";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

export default fp(
  async (app) => {
    await app.register(swagger, {
      openapi: {
        openapi: "3.0.3",
        info: {
          title: "Monogatari API",
          description: "API for the Monogatari Japanese learning application.",
          version: "1.0.0",
        },
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
            },
          },
        },
        security: [{ bearerAuth: [] }],
        tags: [
          { name: "Health", description: "API and database health" },
          { name: "Auth", description: "Registration and authentication" },
          { name: "Users", description: "User profile" },
          { name: "Meetings", description: "Learning meetings and progress" },
          { name: "Flashcards", description: "Spaced-repetition flashcards" },
          { name: "Kana", description: "Kana learning content" },
          { name: "Kanji", description: "Kanji learning content" },
          { name: "Words", description: "Vocabulary content" },
          { name: "Stories", description: "Reading stories" },
          { name: "Question sets", description: "Exercises and question sets" },
        ],
      },
    });

    await app.register(swaggerUi, {
      routePrefix: "/documentation",
      uiConfig: {
        docExpansion: "list",
        deepLinking: true,
      },
    });
  },
  { name: "swagger" },
);
