import type { FastifyRequest } from "fastify";
import type { KanjiParams } from "./kanji.schema.js";
import type { KanjiService } from "./kanji.service.js";

export function createKanjiHandler(service: KanjiService) {
  return {
    async getByChar(req: FastifyRequest<{ Params: KanjiParams }>) {
      return service.getByChar(req.params.kanji_char);
    },
    async listKanji() {
      return service.listKanji();
    },
  };
}
