import fp from "fastify-plugin";
import { buildTokenizer, type Tokenizer } from "../lib/tokenize.js";

// Kamus kuromoji dimuat sekali waktu server start (sekitar 1 detik),
// lalu dipakai ulang di setiap request lewat app.tokenizer.
export default fp(
  async (app) => {
    app.decorate("tokenizer", await buildTokenizer());
  },
  { name: "tokenizer" },
);

declare module "fastify" {
  interface FastifyInstance {
    tokenizer: Tokenizer;
  }
}
