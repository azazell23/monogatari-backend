import Type, { type Static } from "typebox";

const Count = Type.Integer({ minimum: 0 });

// Jumlah review per rating: "1" Lupa, "2" Sulit, "3" Bisa, "4" Mudah.
const ReviewDay = Type.Object({
  date: Type.String({ format: "date" }),
  "1": Count,
  "2": Count,
  "3": Count,
  "4": Count,
});

export const CharacterStatus = Type.Union([
  Type.Literal("mastered"),
  Type.Literal("learning"),
]);
export type CharacterStatus = Static<typeof CharacterStatus>;

// Hanya huruf yang sudah punya kartu. Huruf yang tidak ada di daftar = belum dipelajari.
const CharacterList = Type.Array(
  Type.Object({ char: Type.String(), status: CharacterStatus }),
);

export const UserStats = Type.Object({
  weekly: Type.Object({
    from: Type.String({ format: "date" }), // Senin minggu ini (waktu server)
    to: Type.String({ format: "date" }), // Minggu minggu ini
    meetingsDone: Count, // meeting yang selesai (ketiga step) minggu ini
    newWords: Count, // kosakata yang pertama kali ditemui minggu ini
    reviews: Type.Object({
      total: Count, // jumlah review minggu ini
      days: Type.Array(ReviewDay), // selalu 7 hari, Senin-Minggu
    }),
  }),
  // Jumlah kartu per rating review terakhir: "0" Baru (belum pernah direview), "1"-"4" seperti di atas.
  flashcards: Type.Object({
    "0": Count,
    "1": Count,
    "2": Count,
    "3": Count,
    "4": Count,
  }),
  characters: Type.Object({
    hiragana: CharacterList,
    katakana: CharacterList,
    kanji: CharacterList,
  }),
  vocabulary: Type.Object({
    // id kata (category 'k') dari cerita meeting yang sudah selesai; cocokkan dengan GET /words.
    seenWordIds: Type.Array(Type.Integer()),
  }),
});
export type UserStats = Static<typeof UserStats>;
