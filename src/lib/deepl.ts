// Terjemahan ke Indonesia lewat DeepL, dipakai untuk draf arti kata (Jepang → Indonesia)
// dan draf arti kanji (Inggris dari KANJIDIC2 → Indonesia).
// Key free berakhiran ":fx" → api-free.deepl.com. DEEPL_API_URL hanya untuk mock saat tes.

const MAX_TEXTS = 50; // batas DeepL per request
const MAX_ATTEMPTS = 3; // 429 (terlalu cepat) dan 5xx dicoba ulang; 456 (kuota habis) dan 4xx lain tidak

export type DeeplConfig = {
  apiKey: string | undefined;
  apiUrl: string | undefined;
};

/**
 * Menerjemahkan `texts` dengan satu `context` (kalimat tempat kata itu muncul).
 * Context tidak ikut diterjemahkan dan tidak dihitung kuota.
 * Melempar error kalau key tidak ada atau DeepL menolak; pemanggil yang memutuskan
 * mau gagal atau lanjut tanpa arti.
 */
export async function translateJaToId(
  config: DeeplConfig,
  texts: string[],
  context: string,
): Promise<string[]> {
  return translateToId(config, texts, { source: "JA", context });
}

/** Sama seperti translateJaToId, tapi bahasa sumbernya bisa dipilih. */
export async function translateToId(
  config: DeeplConfig,
  texts: string[],
  opts: { source: "JA" | "EN"; context?: string },
): Promise<string[]> {
  if (!config.apiKey) throw new Error("DEEPL_API_KEY belum diisi");
  const base =
    config.apiUrl ??
    (config.apiKey.endsWith(":fx")
      ? "https://api-free.deepl.com"
      : "https://api.deepl.com");

  const out: string[] = [];
  for (let i = 0; i < texts.length; i += MAX_TEXTS) {
    const body = JSON.stringify({
      text: texts.slice(i, i + MAX_TEXTS),
      source_lang: opts.source,
      target_lang: "ID",
      split_sentences: "0", // teks berupa kata, jangan dipecah per kalimat
      ...(opts.context ? { context: opts.context } : {}),
    });
    let res: Response | undefined;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      res = await fetch(`${base}/v2/translate`, {
        method: "POST",
        headers: {
          Authorization: `DeepL-Auth-Key ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body,
      });
      if (res.status !== 429 && res.status < 500) break;
      if (attempt < MAX_ATTEMPTS)
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
    if (!res || !res.ok)
      throw new Error(`DeepL ${res?.status}: ${await res?.text()}`);
    const data = (await res.json()) as { translations: { text: string }[] };
    out.push(...data.translations.map((t) => t.text));
  }
  return out;
}
