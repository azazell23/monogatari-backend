import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import Type from "typebox";
import { createKanjiAdminHandler } from "../../../../modules/kanji/admin-kanji.handler.js";
import {
  AddKanjiWordBody,
  AdminKanji,
  GenerateKanjiBody,
  GenerateKanjiResult,
  KanjiCharParams,
  KanjiWordParams,
  UpdateKanjiBody,
} from "../../../../modules/kanji/admin-kanji.schema.js";
import { createKanjiAdminService } from "../../../../modules/kanji/admin-kanji.service.js";

const kanji: FastifyPluginAsyncTypebox = async (app) => {
  const handler = createKanjiAdminHandler(createKanjiAdminService(app));

  app.post(
    "/generate",
    {
      schema: {
        tags: ["Admin"],
        summary:
          "Buat kanji baru dari KANJIDIC2 dan tautkan ke kata yang mengandungnya",
        body: GenerateKanjiBody,
        response: { 201: GenerateKanjiResult },
      },
    },
    handler.generate,
  );

  app.get(
    "/:char",
    {
      schema: {
        tags: ["Admin"],
        summary: "Detail kanji beserta contoh katanya",
        params: KanjiCharParams,
        response: { 200: AdminKanji },
      },
    },
    handler.getKanji,
  );

  app.patch(
    "/:char",
    {
      schema: {
        tags: ["Admin"],
        summary: "Ubah arti, bacaan, cerita, atau catatan kanji",
        params: KanjiCharParams,
        body: UpdateKanjiBody,
        response: { 200: AdminKanji },
      },
    },
    handler.updateKanji,
  );

  app.post(
    "/:char/verify",
    {
      schema: {
        tags: ["Admin"],
        summary: "Tandai arti kanji sudah dicek (meaning_source = human)",
        params: KanjiCharParams,
        response: { 200: AdminKanji },
      },
    },
    handler.verifyKanji,
  );

  app.delete(
    "/:char",
    {
      schema: {
        tags: ["Admin"],
        summary: "Hapus kanji (ditolak kalau sudah dipakai meeting)",
        params: KanjiCharParams,
        response: { 204: Type.Null() },
      },
    },
    handler.deleteKanji,
  );

  app.post(
    "/:char/words",
    {
      schema: {
        tags: ["Admin"],
        summary: "Tambah contoh kata untuk kanji",
        params: KanjiCharParams,
        body: AddKanjiWordBody,
        response: { 200: AdminKanji },
      },
    },
    handler.addWord,
  );

  app.delete(
    "/:char/words/:wordId",
    {
      schema: {
        tags: ["Admin"],
        summary: "Hapus contoh kata dari kanji",
        params: KanjiWordParams,
        response: { 200: AdminKanji },
      },
    },
    handler.removeWord,
  );
};

export default kanji;
