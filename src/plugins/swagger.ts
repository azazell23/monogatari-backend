import fp from "fastify-plugin";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

export default fp(
  async (app) => {
    await app.register(swagger, {
      // Sembunyikan semua route admin dari dokumentasi. Endpoint-nya tetap jalan.
      transform: ({ schema, url }) => ({
        url,
        schema: url.startsWith("/api/v1/admin")
          ? { ...schema, hide: true }
          : schema,
      }),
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
          { name: "Simulations", description: "JFT-Basic simulation tests" },
          {
            name: "Subscriptions",
            description: "Plans, trial, and premium status",
          },
          { name: "Kana", description: "Hiragana and katakana list" },
          { name: "Kanji", description: "Kanji taught in published meetings" },
          { name: "Words", description: "Vocabulary from published stories" },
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
