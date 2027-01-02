import fp from "fastify-plugin";
import fastifyPostgres from "@fastify/postgres";

export default fp(
  async (app) => {
    await app.register(fastifyPostgres, {
      host: app.config.DB_HOST,
      port: app.config.DB_PORT,
      user: app.config.DB_USER,
      password: app.config.DB_PASSWORD,
      database: app.config.DB_NAME,
      options: "-c timezone=Asia/Jakarta",
    });
  },
  { name: "db" },
);
