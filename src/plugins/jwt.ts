import fp from "fastify-plugin";
import fastifyJwt from "@fastify/jwt";

// Menambah app.jwt.sign() untuk membuat token dan req.jwtVerify() untuk memeriksanya.
export default fp(
  async (app) => {
    await app.register(fastifyJwt, {
      secret: app.config.JWT_SECRET,
      sign: { expiresIn: app.config.JWT_EXPIRES_IN },
    });
  },
  { name: "jwt" },
);
