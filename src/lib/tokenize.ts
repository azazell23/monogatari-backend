// Pemecah kalimat Jepang untuk server (input cerita oleh admin).
//
// Aturan penggabungan konjugasi di sini SAMA dengan scripts/lib/tokenize.ts.
// Kalau mengubah salah satu, cek juga yang satunya.

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import kuromoji from "kuromoji";
import { isHiragana, isKatakana, toHiragana } from "wanakana";

export type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;
type Morpheme = kuromoji.IpadicFeatures;

/**
 * - create : kata biasa; dicari di words, kalau tidak ada dibuat dari JMdict
 * - link   : partikel / kata bantu; hanya ditautkan kalau sudah ada di words
 * - none   : tanda baca, angka; tidak punya kata
 * - name   : nama diri; tidak punya kata, dilaporkan ke admin
 * - unknown: tidak dikenal kuromoji / bacaannya tidak ketemu; dilaporkan ke admin
 */
export type TokenKind = "create" | "link" | "none" | "name" | "unknown";

export type StoryToken = {
  surface: string; // tulisan di kalimat: 買いました
  base: string | null; // bentuk kamus: 買う
  reading: string | null; // bacaan bentuk kamus: かう (katakana untuk kata katakana)
  kind: TokenKind;
};

export function buildTokenizer(): Promise<Tokenizer> {
  // Path kamus di-resolve dari lokasi paket, bukan dari folder kerja,
  // supaya tetap jalan walau server dijalankan dari dist/ atau folder lain.
  const require = createRequire(import.meta.url);
  const dicPath = join(
    dirname(require.resolve("kuromoji/package.json")),
    "dict",
  );
  return new Promise((resolve, reject) =>
    kuromoji
      .builder({ dicPath })
      .build((err, t) => (err ? reject(err) : resolve(t))),
  );
}

// Kata kerja/sifat + kata bantu (助動詞), bagian 非自立/接尾, dan て/で disatukan
// jadi satu token: 買い + まし + た → 買いました. です tidak ikut digabung.
function groupMorphemes(morphemes: Morpheme[]): Morpheme[][] {
  const groups: Morpheme[][] = [];
  for (const m of morphemes) {
    const last = groups.at(-1);
    const head = last?.[0];
    const attaches =
      last !== undefined &&
      (head?.pos === "動詞" || head?.pos === "形容詞") &&
      m.basic_form !== "です" &&
      (m.pos === "助動詞" ||
        m.pos_detail_1 === "非自立" ||
        m.pos_detail_1 === "接尾" ||
        (m.pos === "助詞" &&
          m.pos_detail_1 === "接続助詞" &&
          (m.surface_form === "て" || m.surface_form === "で")));
    if (attaches) last.push(m);
    else groups.push([m]);
  }
  return groups;
}

// Bacaan bentuk kamus. kuromoji memberi bacaan bentuk yang muncul (買い → カイ),
// jadi bentuk kamusnya dipecah ulang untuk dapat かう.
function baseReading(tokenizer: Tokenizer, base: string): string | null {
  if (isHiragana(base) || isKatakana(base)) return base;
  const parts = tokenizer
    .tokenize(base)
    .map((m) => (m.reading && m.reading !== "*" ? m.reading : null));
  if (parts.some((p) => p === null)) return null;
  return toHiragana(parts.join(""));
}

function kindOf(head: Morpheme, group: Morpheme[]): TokenKind {
  if (group.every((m) => m.pos === "記号")) return "none";
  if (head.word_type === "UNKNOWN") return "unknown";
  if (head.pos === "名詞" && head.pos_detail_1 === "数") return "none";
  if (head.pos === "名詞" && head.pos_detail_1 === "固有名詞") return "name";
  if (head.pos === "助詞" || head.pos === "助動詞") return "link";
  return "create";
}

export function tokenizeLine(tokenizer: Tokenizer, text: string): StoryToken[] {
  return groupMorphemes(tokenizer.tokenize(text)).map((group) => {
    const head = group[0]!;
    const surface = group.map((m) => m.surface_form).join("");
    let kind = kindOf(head, group);
    if (kind === "none" || kind === "name" || kind === "unknown") {
      return { surface, base: null, reading: null, kind };
    }
    const base =
      head.basic_form && head.basic_form !== "*"
        ? head.basic_form
        : head.surface_form;
    // Kalau tidak berubah bentuk (kata benda dsb.), pakai bacaan dari kalimat itu sendiri:
    // 証 di 保険証 dibaca しょう, sedangkan dipecah sendirian jadi あかし.
    const reading =
      group.length === 1 &&
      base === head.surface_form &&
      head.reading &&
      head.reading !== "*"
        ? isKatakana(base)
          ? base
          : toHiragana(head.reading)
        : baseReading(tokenizer, base);
    if (reading === null) kind = "unknown";
    return { surface, base: reading === null ? null : base, reading, kind };
  });
}
