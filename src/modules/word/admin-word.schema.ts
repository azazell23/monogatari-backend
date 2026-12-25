import Type, { type Static } from "typebox";

export const AdminWord = Type.Object({
  id: Type.Integer(),
  text: Type.String(),
  furigana: Type.Union([Type.String(), Type.Null()]),
  romaji: Type.String(),
  meaning: Type.Union([Type.String(), Type.Null()]),
  meaningSource: Type.Union([Type.String(), Type.Null()]),
  usageNote: Type.Union([Type.String(), Type.Null()]),
  extraNote: Type.Union([Type.String(), Type.Null()]),
  pos: Type.Union([Type.String(), Type.Null()]),
});
export type AdminWord = Static<typeof AdminWord>;

export const WordIdParams = Type.Object({
  id: Type.Integer({ minimum: 1 }),
});
export type WordIdParams = Static<typeof WordIdParams>;

// Sekaligus tombol verify: setiap PATCH yang berhasil menandai arti sebagai "human".
// Kirim body kosong {} untuk memverifikasi arti yang sudah ada tanpa mengubahnya.
export const UpdateWordBody = Type.Object(
  {
    meaning: Type.Optional(Type.String({ minLength: 1 })),
    usageNote: Type.Optional(Type.String()),
    extraNote: Type.Optional(Type.String()),
  },
  { additionalProperties: false },
);
export type UpdateWordBody = Static<typeof UpdateWordBody>;
