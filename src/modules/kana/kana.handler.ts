import type { FastifyReply, FastifyRequest } from "fastify";
import type { KanaService } from "./kana.service.js";
import type { KanaGroupParams } from "./kana.schema.js";

export function createKanaHandler(service: KanaService) {
  return {
    async getKanaByGroup(req: FastifyRequest<{ Params: KanaGroupParams }>) {
      const key = req.params.key;
      const kana = await service.getKanaByGroup({ key });
      return kana;
    },
    async listKana() {
      return service.listKana();
    },
  };
}
