import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  AddKanjiWordBody,
  GenerateKanjiBody,
  KanjiCharParams,
  KanjiWordParams,
  UpdateKanjiBody,
} from "./admin-kanji.schema.ts";
import type { KanjiAdminService } from "./admin-kanji.service.js";

export function createKanjiAdminHandler(service: KanjiAdminService) {
  return {
    async generate(
      req: FastifyRequest<{ Body: GenerateKanjiBody }>,
      reply: FastifyReply,
    ) {
      const result = await service.generate(req.body.chars);
      return reply.code(201).send(result);
    },
    async getKanji(req: FastifyRequest<{ Params: KanjiCharParams }>) {
      return service.findOne(req.params.char);
    },
    async updateKanji(
      req: FastifyRequest<{ Params: KanjiCharParams; Body: UpdateKanjiBody }>,
    ) {
      return service.update(req.params.char, req.body);
    },
    async verifyKanji(req: FastifyRequest<{ Params: KanjiCharParams }>) {
      return service.verify(req.params.char);
    },
    async deleteKanji(
      req: FastifyRequest<{ Params: KanjiCharParams }>,
      reply: FastifyReply,
    ) {
      await service.remove(req.params.char);
      return reply.code(204).send();
    },
    async addWord(
      req: FastifyRequest<{ Params: KanjiCharParams; Body: AddKanjiWordBody }>,
    ) {
      return service.addWord(req.params.char, req.body.wordId);
    },
    async removeWord(req: FastifyRequest<{ Params: KanjiWordParams }>) {
      return service.removeWord(req.params.char, req.params.wordId);
    },
  };
}
