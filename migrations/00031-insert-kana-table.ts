import type { Client } from "pg";

// Data dasar hiragana & katakana (gojuon, 46 huruf per aksara).
// order_no = posisi kolom vokal (a i u e o), jadi baris ya & wa
// punya nomor yang bolong supaya tetap lurus kalau ditampilkan sebagai grid.
// tip, example_word, example_gloss sengaja dibiarkan NULL: itu konten
// yang ditulis tim materi, bukan data turunan.

export async function up(client: Client) {
  await client.query(`
    INSERT INTO kana_groups (key, script, row_char) VALUES
      ('hira_a',  'hiragana', 'あ'),
      ('hira_ka', 'hiragana', 'か'),
      ('hira_sa', 'hiragana', 'さ'),
      ('hira_ta', 'hiragana', 'た'),
      ('hira_na', 'hiragana', 'な'),
      ('hira_ha', 'hiragana', 'は'),
      ('hira_ma', 'hiragana', 'ま'),
      ('hira_ya', 'hiragana', 'や'),
      ('hira_ra', 'hiragana', 'ら'),
      ('hira_wa', 'hiragana', 'わ'),
      ('hira_n',  'hiragana', 'ん'),
      ('kata_a',  'katakana', 'ア'),
      ('kata_ka', 'katakana', 'カ'),
      ('kata_sa', 'katakana', 'サ'),
      ('kata_ta', 'katakana', 'タ'),
      ('kata_na', 'katakana', 'ナ'),
      ('kata_ha', 'katakana', 'ハ'),
      ('kata_ma', 'katakana', 'マ'),
      ('kata_ya', 'katakana', 'ヤ'),
      ('kata_ra', 'katakana', 'ラ'),
      ('kata_wa', 'katakana', 'ワ'),
      ('kata_n',  'katakana', 'ン')
    ON CONFLICT (key) DO NOTHING;

    INSERT INTO kana (char, group_key, order_no, romaji) VALUES
      -- hiragana
      ('あ', 'hira_a',  1, 'a'),   ('い', 'hira_a',  2, 'i'),   ('う', 'hira_a',  3, 'u'),   ('え', 'hira_a',  4, 'e'),  ('お', 'hira_a',  5, 'o'),
      ('か', 'hira_ka', 1, 'ka'),  ('き', 'hira_ka', 2, 'ki'),  ('く', 'hira_ka', 3, 'ku'),  ('け', 'hira_ka', 4, 'ke'), ('こ', 'hira_ka', 5, 'ko'),
      ('さ', 'hira_sa', 1, 'sa'),  ('し', 'hira_sa', 2, 'shi'), ('す', 'hira_sa', 3, 'su'),  ('せ', 'hira_sa', 4, 'se'), ('そ', 'hira_sa', 5, 'so'),
      ('た', 'hira_ta', 1, 'ta'),  ('ち', 'hira_ta', 2, 'chi'), ('つ', 'hira_ta', 3, 'tsu'), ('て', 'hira_ta', 4, 'te'), ('と', 'hira_ta', 5, 'to'),
      ('な', 'hira_na', 1, 'na'),  ('に', 'hira_na', 2, 'ni'),  ('ぬ', 'hira_na', 3, 'nu'),  ('ね', 'hira_na', 4, 'ne'), ('の', 'hira_na', 5, 'no'),
      ('は', 'hira_ha', 1, 'ha'),  ('ひ', 'hira_ha', 2, 'hi'),  ('ふ', 'hira_ha', 3, 'fu'),  ('へ', 'hira_ha', 4, 'he'), ('ほ', 'hira_ha', 5, 'ho'),
      ('ま', 'hira_ma', 1, 'ma'),  ('み', 'hira_ma', 2, 'mi'),  ('む', 'hira_ma', 3, 'mu'),  ('め', 'hira_ma', 4, 'me'), ('も', 'hira_ma', 5, 'mo'),
      ('や', 'hira_ya', 1, 'ya'),                               ('ゆ', 'hira_ya', 3, 'yu'),                              ('よ', 'hira_ya', 5, 'yo'),
      ('ら', 'hira_ra', 1, 'ra'),  ('り', 'hira_ra', 2, 'ri'),  ('る', 'hira_ra', 3, 'ru'),  ('れ', 'hira_ra', 4, 're'), ('ろ', 'hira_ra', 5, 'ro'),
      ('わ', 'hira_wa', 1, 'wa'),                                                                                       ('を', 'hira_wa', 5, 'wo'),
      ('ん', 'hira_n',  1, 'n'),
      -- katakana
      ('ア', 'kata_a',  1, 'a'),   ('イ', 'kata_a',  2, 'i'),   ('ウ', 'kata_a',  3, 'u'),   ('エ', 'kata_a',  4, 'e'),  ('オ', 'kata_a',  5, 'o'),
      ('カ', 'kata_ka', 1, 'ka'),  ('キ', 'kata_ka', 2, 'ki'),  ('ク', 'kata_ka', 3, 'ku'),  ('ケ', 'kata_ka', 4, 'ke'), ('コ', 'kata_ka', 5, 'ko'),
      ('サ', 'kata_sa', 1, 'sa'),  ('シ', 'kata_sa', 2, 'shi'), ('ス', 'kata_sa', 3, 'su'),  ('セ', 'kata_sa', 4, 'se'), ('ソ', 'kata_sa', 5, 'so'),
      ('タ', 'kata_ta', 1, 'ta'),  ('チ', 'kata_ta', 2, 'chi'), ('ツ', 'kata_ta', 3, 'tsu'), ('テ', 'kata_ta', 4, 'te'), ('ト', 'kata_ta', 5, 'to'),
      ('ナ', 'kata_na', 1, 'na'),  ('ニ', 'kata_na', 2, 'ni'),  ('ヌ', 'kata_na', 3, 'nu'),  ('ネ', 'kata_na', 4, 'ne'), ('ノ', 'kata_na', 5, 'no'),
      ('ハ', 'kata_ha', 1, 'ha'),  ('ヒ', 'kata_ha', 2, 'hi'),  ('フ', 'kata_ha', 3, 'fu'),  ('ヘ', 'kata_ha', 4, 'he'), ('ホ', 'kata_ha', 5, 'ho'),
      ('マ', 'kata_ma', 1, 'ma'),  ('ミ', 'kata_ma', 2, 'mi'),  ('ム', 'kata_ma', 3, 'mu'),  ('メ', 'kata_ma', 4, 'me'), ('モ', 'kata_ma', 5, 'mo'),
      ('ヤ', 'kata_ya', 1, 'ya'),                               ('ユ', 'kata_ya', 3, 'yu'),                              ('ヨ', 'kata_ya', 5, 'yo'),
      ('ラ', 'kata_ra', 1, 'ra'),  ('リ', 'kata_ra', 2, 'ri'),  ('ル', 'kata_ra', 3, 'ru'),  ('レ', 'kata_ra', 4, 're'), ('ロ', 'kata_ra', 5, 'ro'),
      ('ワ', 'kata_wa', 1, 'wa'),                                                                                       ('ヲ', 'kata_wa', 5, 'wo'),
      ('ン', 'kata_n',  1, 'n')
    ON CONFLICT (char) DO NOTHING;
  `);
}

export async function down(client: Client) {
  await client.query(`
    DELETE FROM kana WHERE group_key LIKE 'hira\\_%' OR group_key LIKE 'kata\\_%';
    DELETE FROM kana_groups WHERE key LIKE 'hira\\_%' OR key LIKE 'kata\\_%';
  `);
}
