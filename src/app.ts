import { join } from "node:path";
import Fastify, { type FastifyServerOptions } from "fastify";
import fastifyEnv from "@fastify/env";
import autoload from "@fastify/autoload";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

const envSchema = {
  type: "object",
  required: ["DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"],
  properties: {
    NODE_ENV: { type: "string", default: "development" },
    HOST: { type: "string", default: "0.0.0.0" },
    PORT: { type: "number", default: 3000 },
    DB_HOST: { type: "string", default: "localhost" },
    DB_PORT: { type: "number", default: 5432 },
    DB_USER: { type: "string" },
    DB_PASSWORD: { type: "string" },
    DB_NAME: { type: "string" },

    JWT_SECRET: { type: "string", minLength: 32 },
    JWT_EXPIRES_IN: { type: "string", default: "30d" },

    DEEPL_API_KEY: { type: "string" },
    DEEPL_API_URL: { type: "string" }, // hanya untuk mock saat tes
  },
};

export async function buildApp(opts: FastifyServerOptions = {}) {
  const app = Fastify({
    logger: true,
    ...opts,
  }).withTypeProvider<TypeBoxTypeProvider>();

  await app.register(fastifyEnv, { schema: envSchema, dotenv: false }); // 1. config
  await app.register(autoload, { dir: join(import.meta.dirname, "plugins") }); // 2. plugin
  await app.register(autoload, {
    dir: join(import.meta.dirname, "routes"),
    options: { prefix: "/api" },
    routeParams: true,
    autoHooks: true,
    cascadeHooks: true,
    ignorePattern: /\.test\.ts$/,
  });

  return app;
}
