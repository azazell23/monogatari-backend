-- Data demo Monogatari: 3 meeting yang sudah published.
--   c1  Hiragana  (phase 1, kana_group hira_a)  story "Selamat pagi"
--   c2  Katakana  (phase 2, kana_group kata_a)  story "Di kafe"
--   m1  Kanji 水・飲・店 (phase 3 / a1)        story "Beli minum"
--
-- Dibuat lewat service admin yang asli (tokenizer, JMdict, jkindrix), lalu arti, pengecoh
-- soal, dan latihan setelah story diisi, dan setiap meeting lolos cek publish.
--
-- Syarat: migration sudah jalan (phases, kana_groups, kana sudah terisi dari migration),
-- dan tabel konten masih kosong. Jalankan: npm run seed:demo
-- Mengulang dari awal: TRUNCATE meetings, words, kanji CASCADE; lalu jalankan lagi.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM meetings) OR EXISTS (SELECT 1 FROM words) OR EXISTS (SELECT 1 FROM kanji) THEN
    RAISE EXCEPTION 'Tabel meetings/words/kanji sudah berisi data. Kosongkan dulu: TRUNCATE meetings, words, kanji CASCADE;';
  END IF;
END $$;


-- Kata (arti sudah diverifikasi)
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (1, 'おはよう', 'ohayou', 'おはよう', 'k', 'selamat pagi', 'human', NULL, NULL, 'int', 1612820);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (2, 'げんき', 'genki', 'げんき', 'k', 'sehat; bersemangat', 'human', NULL, NULL, 'adj-na,n', 1260720);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (3, 'はい', 'hai', 'はい', 'k', 'ya', 'human', NULL, NULL, 'int', 1010080);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (4, 'コーヒー', 'koohii', 'コーヒー', 'k', 'kopi', 'human', NULL, NULL, 'n', 1049180);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (5, 'ケーキ', 'keeki', 'ケーキ', 'k', 'kue', 'human', NULL, NULL, 'n', 1047860);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (6, 'くださる', 'kudasaru', 'くださる', 'k', 'memberi (bentuk hormat); ください = tolong berikan', 'human', NULL, NULL, 'v5aru,vt', 1184280);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (7, 'アイス', 'aisu', 'アイス', 'k', 'es krim', 'human', NULL, NULL, 'n', 1013970);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (8, 'ある', 'aru', 'ある', 'k', 'ada (untuk benda mati)', 'human', NULL, NULL, 'v5r-i,vi', 1296400);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (9, 'ありがとう', 'arigatou', 'ありがとう', 'k', 'terima kasih', 'human', NULL, NULL, 'int', 1586820);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (10, 'この', 'kono', 'この', 'k', 'ini (dekat pembicara)', 'human', NULL, NULL, 'adj-pn', 1582920);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (11, '店', 'mise', 'みせ', 'k', 'toko', 'human', NULL, NULL, 'n', 1582120);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (12, '水', 'mizu', 'みず', 'k', 'air', 'human', NULL, NULL, 'n', 1371260);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (13, '毎日', 'mainichi', 'まいにち', 'k', 'setiap hari', 'human', NULL, NULL, 'n,adv', 1524720);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (14, '飲む', 'nomu', 'のむ', 'k', 'minum', 'human', NULL, NULL, 'v5m,vt', 1169870);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (15, '会う', 'au', 'あう', 'k', 'bertemu', 'human', NULL, NULL, 'v5u,vi', 1198180);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (16, '青', 'ao', 'あお', 'k', 'biru', 'human', NULL, NULL, 'n,adj-no', 1381380);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (17, '家', 'ie', 'いえ', 'k', 'rumah', 'human', NULL, NULL, 'n', 1191730);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (18, 'いい', 'ii', 'いい', 'k', 'baik; bagus', 'human', NULL, NULL, 'adj-ix', 2820690);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (19, '上', 'ue', 'うえ', 'k', 'atas', 'human', NULL, NULL, 'n,adj-no', 1352130);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (20, '言う', 'iu', 'いう', 'k', 'berkata', 'human', NULL, NULL, 'v5u,vt', 1587040);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (21, 'ええ', 'ee', 'ええ', 'k', 'ya (santai)', 'human', NULL, NULL, 'int', 1001140);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (22, '多い', 'ooi', 'おおい', 'k', 'banyak', 'human', NULL, NULL, 'adj-i', 1407460);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (23, '王', 'ou', 'おう', 'k', 'raja', 'human', NULL, NULL, 'n,n-suf', 1629200);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (24, 'アメリカ', 'amerika', 'アメリカ', 'k', 'Amerika', 'human', NULL, NULL, 'n', 1149830);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (25, 'イタリア', 'itaria', 'イタリア', 'k', 'Italia', 'human', NULL, NULL, 'n', 1021360);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (26, 'イカ', 'ika', 'イカ', 'k', 'cumi-cumi', 'human', NULL, NULL, 'n', 1171570);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (27, 'ウール', 'uuru', 'ウール', 'k', 'wol', 'human', NULL, NULL, 'n', 1025010);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (28, 'ウイルス', 'uirusu', 'ウイルス', 'k', 'virus', 'human', NULL, NULL, 'n', 1025450);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (29, 'エアコン', 'eakon', 'エアコン', 'k', 'AC (pendingin ruangan)', 'human', NULL, NULL, 'n', 1027180);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (30, 'エレベーター', 'erebeetaa', 'エレベーター', 'k', 'lift', 'human', NULL, NULL, 'n', 1030630);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (31, 'オレンジ', 'orenji', 'オレンジ', 'k', 'jeruk', 'human', NULL, NULL, 'n,adj-no', 1035860);
INSERT INTO words (id, text, romaji, furigana, category, meaning, meaning_source, usage_note, extra_note, pos, jmdict_id) VALUES (32, 'オイル', 'oiru', 'オイル', 'k', 'minyak; oli', 'human', NULL, NULL, 'n', 1033900);

-- Contoh kata untuk kana あ行 dan ア行
INSERT INTO kana_words (id, "char", word_id) VALUES (1, 'あ', 15);
INSERT INTO kana_words (id, "char", word_id) VALUES (2, 'あ', 16);
INSERT INTO kana_words (id, "char", word_id) VALUES (3, 'い', 17);
INSERT INTO kana_words (id, "char", word_id) VALUES (4, 'い', 18);
INSERT INTO kana_words (id, "char", word_id) VALUES (5, 'う', 19);
INSERT INTO kana_words (id, "char", word_id) VALUES (6, 'う', 20);
INSERT INTO kana_words (id, "char", word_id) VALUES (7, 'え', 21);
INSERT INTO kana_words (id, "char", word_id) VALUES (8, 'え', 17);
INSERT INTO kana_words (id, "char", word_id) VALUES (9, 'お', 22);
INSERT INTO kana_words (id, "char", word_id) VALUES (10, 'お', 23);
INSERT INTO kana_words (id, "char", word_id) VALUES (11, 'ア', 7);
INSERT INTO kana_words (id, "char", word_id) VALUES (12, 'ア', 24);
INSERT INTO kana_words (id, "char", word_id) VALUES (13, 'イ', 25);
INSERT INTO kana_words (id, "char", word_id) VALUES (14, 'イ', 26);
INSERT INTO kana_words (id, "char", word_id) VALUES (15, 'ウ', 27);
INSERT INTO kana_words (id, "char", word_id) VALUES (16, 'ウ', 28);
INSERT INTO kana_words (id, "char", word_id) VALUES (17, 'エ', 29);
INSERT INTO kana_words (id, "char", word_id) VALUES (18, 'エ', 30);
INSERT INTO kana_words (id, "char", word_id) VALUES (19, 'オ', 31);
INSERT INTO kana_words (id, "char", word_id) VALUES (20, 'オ', 32);

-- Kanji meeting m1
INSERT INTO kanji ("char", meaning, meaning_source, story, reading_on_yomi, reading_kun_yomi, note) VALUES ('水', 'air', 'human', NULL, 'スイ', 'みず、みず-', NULL);
INSERT INTO kanji ("char", meaning, meaning_source, story, reading_on_yomi, reading_kun_yomi, note) VALUES ('飲', 'minum', 'human', NULL, 'イン、オン', 'の.む、-の.み', NULL);
INSERT INTO kanji ("char", meaning, meaning_source, story, reading_on_yomi, reading_kun_yomi, note) VALUES ('店', 'toko', 'human', NULL, 'テン', 'みせ、たな', NULL);

-- Contoh kata kanji
INSERT INTO kanji_words (id, "char", word_id) VALUES (1, '水', 12);
INSERT INTO kanji_words (id, "char", word_id) VALUES (2, '飲', 14);
INSERT INTO kanji_words (id, "char", word_id) VALUES (3, '店', 11);

-- Meeting
INSERT INTO meetings (id, order_no, phase_id, title, learn_type, kana_group_key, status) VALUES ('c1', 1, 1, 'あ・い・う・え・お', 'kana', 'hira_a', 'published');
INSERT INTO meetings (id, order_no, phase_id, title, learn_type, kana_group_key, status) VALUES ('c2', 2, 2, 'ア・イ・ウ・エ・オ', 'kana', 'kata_a', 'published');
INSERT INTO meetings (id, order_no, phase_id, title, learn_type, kana_group_key, status) VALUES ('m1', 3, 3, '水・飲・店', 'kanji', NULL, 'published');

-- Story (satu per meeting)
INSERT INTO stories (id, meeting_id, title, series, part_no, image) VALUES ('s_c1', 'c1', 'Selamat pagi', NULL, NULL, NULL);
INSERT INTO stories (id, meeting_id, title, series, part_no, image) VALUES ('s_c2', 'c2', 'Di kafe', NULL, NULL, NULL);
INSERT INTO stories (id, meeting_id, title, series, part_no, image) VALUES ('s_m1', 'm1', 'Beli minum', NULL, NULL, NULL);

-- Scene
INSERT INTO scenes (id, story_id, order_no, bg, caption) VALUES (1, 's_c1', 1, NULL, 'Pagi hari di asrama');
INSERT INTO scenes (id, story_id, order_no, bg, caption) VALUES (2, 's_c2', 1, NULL, 'Siang hari di kafe');
INSERT INTO scenes (id, story_id, order_no, bg, caption) VALUES (3, 's_m1', 1, NULL, 'Di toko dekat stasiun');

-- Baris percakapan
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (1, 1, 1, 'Siti', 'Selamat pagi.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (2, 1, 2, 'Tanaka', 'Pagi. Apa kabar?');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (3, 1, 3, 'Siti', 'Ya, baik.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (4, 2, 1, 'Siti', 'Kopi dan kue, ya.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (5, 2, 2, 'Pelayan', 'Baik, kopi dan kue ya.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (6, 2, 3, 'Pelayan', 'Ada es krim juga, lho.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (7, 2, 4, 'Siti', 'Terima kasih.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (8, 3, 1, 'Siti', 'Di toko ini ada air?');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (9, 3, 2, 'Tanaka', 'Ya, ada.');
INSERT INTO story_lines (id, scene_id, order_no, speaker, translation) VALUES (10, 3, 3, 'Siti', 'Saya minum air setiap hari.');

-- Token tiap baris (furigana/romaji bentuk di kalimat)
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (4, 1, 4, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (6, 2, 2, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (8, 2, 4, '？', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (10, 3, 2, '、', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (13, 3, 5, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (17, 4, 4, '、', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (19, 4, 6, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (21, 5, 2, '、', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (27, 5, 8, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (32, 6, 5, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (36, 7, 4, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (44, 8, 8, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (46, 9, 2, '、', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (48, 9, 4, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (50, 10, 2, '、', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (54, 10, 6, '。', NULL, NULL, NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (1, 1, 1, 'おはよう', NULL, 'ohayou', 1);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (2, 1, 2, 'ござい', NULL, 'gozai', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (3, 1, 3, 'ます', NULL, 'masu', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (5, 2, 1, 'おはよう', NULL, 'ohayou', 1);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (7, 2, 3, 'げんき', NULL, 'genki', 2);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (9, 3, 1, 'はい', NULL, 'hai', 3);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (11, 3, 3, 'げんき', NULL, 'genki', 2);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (12, 3, 4, 'です', NULL, 'desu', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (14, 4, 1, 'コーヒー', NULL, 'koohii', 4);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (15, 4, 2, 'と', NULL, 'to', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (16, 4, 3, 'ケーキ', NULL, 'keeki', 5);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (18, 4, 5, 'ください', NULL, 'kudasai', 6);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (20, 5, 1, 'はい', NULL, 'hai', 3);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (22, 5, 3, 'コーヒー', NULL, 'koohii', 4);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (23, 5, 4, 'と', NULL, 'to', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (24, 5, 5, 'ケーキ', NULL, 'keeki', 5);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (25, 5, 6, 'です', NULL, 'desu', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (26, 5, 7, 'ね', NULL, 'ne', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (28, 6, 1, 'アイス', NULL, 'aisu', 7);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (29, 6, 2, 'も', NULL, 'mo', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (30, 6, 3, 'あります', NULL, 'arimasu', 8);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (31, 6, 4, 'よ', NULL, 'yo', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (33, 7, 1, 'ありがとう', NULL, 'arigatou', 9);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (34, 7, 2, 'ござい', NULL, 'gozai', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (35, 7, 3, 'ます', NULL, 'masu', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (37, 8, 1, 'この', NULL, 'kono', 10);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (38, 8, 2, '店', 'みせ', 'mise', 11);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (39, 8, 3, 'に', NULL, 'ni', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (40, 8, 4, '水', 'みず', 'mizu', 12);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (41, 8, 5, 'は', NULL, 'wa', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (42, 8, 6, 'あります', NULL, 'arimasu', 8);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (43, 8, 7, 'か', NULL, 'ka', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (45, 9, 1, 'はい', NULL, 'hai', 3);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (47, 9, 3, 'あります', NULL, 'arimasu', 8);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (49, 10, 1, '毎日', 'まいにち', 'mainichi', 13);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (51, 10, 3, '水', 'みず', 'mizu', 12);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (52, 10, 4, 'を', NULL, 'o', NULL);
INSERT INTO line_tokens (id, line_id, order_no, surface, furigana, romaji, word_id) VALUES (53, 10, 5, '飲みます', 'のみます', 'nomimasu', 14);

-- Kanji yang diajarkan di meeting kanji
INSERT INTO meeting_kanji (meeting_id, kanji_char, order_no) VALUES ('m1', '水', 1);
INSERT INTO meeting_kanji (meeting_id, kanji_char, order_no) VALUES ('m1', '飲', 2);
INSERT INTO meeting_kanji (meeting_id, kanji_char, order_no) VALUES ('m1', '店', 3);

-- Set latihan: ex_<meeting>_c (kanji) dan ex_<meeting>_as (setelah story)
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_m1_c', 'm1', 'latihan', 'Latihan kanji', -1);
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_c1_c', 'c1', 'latihan', 'Latihan huruf', -1);
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_c2_c', 'c2', 'latihan', 'Latihan huruf', -1);
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_c1_as', 'c1', 'latihan', 'Latihan cerita', -1);
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_c2_as', 'c2', 'latihan', 'Latihan cerita', -1);
INSERT INTO question_sets (id, meeting_id, kind, title, time_limit_sec) VALUES ('ex_m1_as', 'm1', 'latihan', 'Latihan cerita', -1);

-- Soal
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (1, 'ex_m1_c', NULL, 1, 'choice', 'Pilih on''yomi kanji ini', '{"text": "水"}', '["スイ", "イン", "テン", "ミン"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (2, 'ex_m1_c', NULL, 2, 'choice', 'Pilih kun''yomi kanji ini', '{"text": "水"}', '["みず", "みせ", "のみ", "あめ"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (3, 'ex_m1_c', NULL, 3, 'choice', 'Pilih on''yomi kanji ini', '{"text": "飲"}', '["イン", "スイ", "テン", "カン"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (4, 'ex_m1_c', NULL, 4, 'choice', 'Pilih kun''yomi kanji ini', '{"text": "飲"}', '["の(む)", "み(る)", "よ(む)", "か(う)"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (5, 'ex_m1_c', NULL, 5, 'choice', 'Pilih on''yomi kanji ini', '{"text": "店"}', '["テン", "イン", "スイ", "セン"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (6, 'ex_m1_c', NULL, 6, 'choice', 'Pilih kun''yomi kanji ini', '{"text": "店"}', '["みせ", "みず", "いえ", "まち"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (7, 'ex_c1_as', NULL, 1, 'choice', 'Bagaimana kabar Siti?', '{"text": "げんき？"}', '["Baik", "Sakit", "Lelah"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (8, 'ex_c2_as', NULL, 1, 'choice', 'Apa yang dipesan Siti?', '{"text": "コーヒーとケーキ、ください。"}', '["Kopi dan kue", "Es krim dan kopi", "Teh dan kue"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation) VALUES (9, 'ex_m1_as', NULL, 1, 'choice', 'Apa yang Siti minum setiap hari?', '{"text": "毎日、水を飲みます。"}', '["Air", "Kopi", "Teh"]', '{"index": 0}', NULL);
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (10, 'ex_c1_c', NULL, 1, 'choice', 'Pilih romaji huruf ini', '{"text": "あ"}', '["a", "i", "u", "e"]', '{"index": 0}', NULL, 'あ');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (11, 'ex_c1_c', NULL, 2, 'choice', 'Pilih romaji huruf ini', '{"text": "い"}', '["i", "u", "e", "o"]', '{"index": 0}', NULL, 'い');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (12, 'ex_c1_c', NULL, 3, 'choice', 'Pilih romaji huruf ini', '{"text": "う"}', '["u", "e", "o", "a"]', '{"index": 0}', NULL, 'う');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (13, 'ex_c1_c', NULL, 4, 'choice', 'Pilih romaji huruf ini', '{"text": "え"}', '["e", "o", "a", "i"]', '{"index": 0}', NULL, 'え');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (14, 'ex_c1_c', NULL, 5, 'choice', 'Pilih romaji huruf ini', '{"text": "お"}', '["o", "a", "i", "u"]', '{"index": 0}', NULL, 'お');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (15, 'ex_c2_c', NULL, 1, 'choice', 'Pilih romaji huruf ini', '{"text": "ア"}', '["a", "i", "u", "e"]', '{"index": 0}', NULL, 'ア');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (16, 'ex_c2_c', NULL, 2, 'choice', 'Pilih romaji huruf ini', '{"text": "イ"}', '["i", "u", "e", "o"]', '{"index": 0}', NULL, 'イ');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (17, 'ex_c2_c', NULL, 3, 'choice', 'Pilih romaji huruf ini', '{"text": "ウ"}', '["u", "e", "o", "a"]', '{"index": 0}', NULL, 'ウ');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (18, 'ex_c2_c', NULL, 4, 'choice', 'Pilih romaji huruf ini', '{"text": "エ"}', '["e", "o", "a", "i"]', '{"index": 0}', NULL, 'エ');
INSERT INTO questions (id, set_id, section_id, order_no, type, label, prompt, options, answer, explanation, kana_char) VALUES (19, 'ex_c2_c', NULL, 5, 'choice', 'Pilih romaji huruf ini', '{"text": "オ"}', '["o", "a", "i", "u"]', '{"index": 0}', NULL, 'オ');

-- Bentuk konjugasi kata
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (1, 2, 'げんきだった', 'ta_form', 'genkidatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (2, 2, 'げんきで', 'te_form', 'genkide', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (3, 2, 'げんきではない', 'nai_form', 'genkidehanai', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (4, 2, 'げんきな', 'attributive', 'genkina', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (5, 2, 'げんきでした', 'polite_past', 'genkideshita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (6, 2, 'げんきではなかった', 'nakatta_form', 'genkidehanakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (7, 2, 'げんきです', 'polite_nonpast', 'genkidesu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (8, 2, 'げんきではありません', 'polite_negative', 'genkidehaarimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (9, 2, 'げんきではありませんでした', 'polite_past_negative', 'genkidehaarimasendeshita', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (10, 6, 'くださられる', 'passive', 'kudasarareru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (11, 6, 'くださった', 'ta_form', 'kudasatta', NULL, 7);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (12, 6, 'くださって', 'te_form', 'kudasatte', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (13, 6, 'くださらない', 'nai_form', 'kudasaranai', NULL, 6);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (14, 6, 'くださらせる', 'causative', 'kudasaraseru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (15, 6, 'くだされる', 'potential', 'kudasareru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (16, 6, 'ください', 'imperative', 'kudasai', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (17, 6, 'くださろう', 'volitional', 'kudasarou', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (18, 6, 'くださいました', 'polite_past', 'kudasaimashita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (19, 6, 'くださらなかった', 'nakatta_form', 'kudasaranakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (20, 6, 'くだされば', 'conditional_ba', 'kudasareba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (21, 6, 'くださいます', 'polite_nonpast', 'kudasaimasu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (22, 6, 'くださいません', 'polite_negative', 'kudasaimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (23, 6, 'くださったら', 'conditional_tara', 'kudasattara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (24, 6, 'くださいませんでした', 'polite_past_negative', 'kudasaimasendeshita', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (25, 8, '', 'passive', '', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (26, 8, 'あった', 'ta_form', 'atta', NULL, 7);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (27, 8, 'あって', 'te_form', 'atte', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (28, 8, 'ない', 'nai_form', 'nai', NULL, 6);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (29, 8, '', 'causative', '', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (30, 8, '', 'potential', '', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (31, 8, 'あれ', 'imperative', 'are', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (32, 8, 'あろう', 'volitional', 'arou', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (33, 8, 'ありました', 'polite_past', 'arimashita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (34, 8, 'なかった', 'nakatta_form', 'nakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (35, 8, 'あれば', 'conditional_ba', 'areba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (36, 8, 'あります', 'polite_nonpast', 'arimasu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (37, 8, 'ありません', 'polite_negative', 'arimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (38, 8, 'あったら', 'conditional_tara', 'attara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (39, 8, 'ありませんでした', 'polite_past_negative', 'arimasendeshita', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (40, 14, '飲まれる', 'passive', 'nomareru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (41, 14, '飲んだ', 'ta_form', 'nonda', NULL, 7);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (42, 14, '飲んで', 'te_form', 'nonde', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (43, 14, '飲まない', 'nai_form', 'nomanai', NULL, 6);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (44, 14, '飲ませる', 'causative', 'nomaseru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (45, 14, '飲める', 'potential', 'nomeru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (46, 14, '飲め', 'imperative', 'nome', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (47, 14, '飲もう', 'volitional', 'nomou', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (48, 14, '飲みました', 'polite_past', 'nomimashita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (49, 14, '飲まなかった', 'nakatta_form', 'nomanakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (50, 14, '飲めば', 'conditional_ba', 'nomeba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (51, 14, '飲みます', 'polite_nonpast', 'nomimasu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (52, 14, '飲みません', 'polite_negative', 'nomimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (53, 14, '飲んだら', 'conditional_tara', 'nondara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (54, 14, '飲みませんでした', 'polite_past_negative', 'nomimasendeshita', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (55, 15, '会われる', 'passive', 'awareru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (56, 15, '会った', 'ta_form', 'atta', NULL, 7);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (57, 15, '会って', 'te_form', 'atte', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (58, 15, '会わない', 'nai_form', 'awanai', NULL, 6);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (59, 15, '会わせる', 'causative', 'awaseru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (60, 15, '会える', 'potential', 'aeru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (61, 15, '会え', 'imperative', 'ae', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (62, 15, '会おう', 'volitional', 'aou', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (63, 15, '会いました', 'polite_past', 'aimashita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (64, 15, '会わなかった', 'nakatta_form', 'awanakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (65, 15, '会えば', 'conditional_ba', 'aeba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (66, 15, '会います', 'polite_nonpast', 'aimasu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (67, 15, '会いません', 'polite_negative', 'aimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (68, 15, '会ったら', 'conditional_tara', 'attara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (69, 15, '会いませんでした', 'polite_past_negative', 'aimasendeshita', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (70, 18, 'よかった', 'past', 'yokatta', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (71, 18, 'よくて', 'te_form', 'yokute', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (72, 18, 'よくない', 'negative', 'yokunai', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (73, 18, 'よく', 'adverbial', 'yoku', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (74, 18, 'よくなかった', 'past_negative', 'yokunakatta', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (75, 18, 'よければ', 'conditional_ba', 'yokereba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (76, 18, 'よかったら', 'conditional_tara', 'yokattara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (77, 20, '言われる', 'passive', 'iwareru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (78, 20, '言った', 'ta_form', 'itta', NULL, 7);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (79, 20, '言って', 'te_form', 'itte', NULL, 5);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (80, 20, '言わない', 'nai_form', 'iwanai', NULL, 6);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (81, 20, '言わせる', 'causative', 'iwaseru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (82, 20, '言える', 'potential', 'ieru', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (83, 20, '言え', 'imperative', 'ie', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (84, 20, '言おう', 'volitional', 'iou', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (85, 20, '言いました', 'polite_past', 'iimashita', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (86, 20, '言わなかった', 'nakatta_form', 'iwanakatta', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (87, 20, '言えば', 'conditional_ba', 'ieba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (88, 20, '言います', 'polite_nonpast', 'iimasu', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (89, 20, '言いません', 'polite_negative', 'iimasen', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (90, 20, '言ったら', 'conditional_tara', 'ittara', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (91, 20, '言いませんでした', 'polite_past_negative', 'iimasendeshita', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (92, 22, '多かった', 'past', 'ookatta', NULL, 2);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (93, 22, '多くて', 'te_form', 'ookute', NULL, 4);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (94, 22, '多くない', 'negative', 'ookunai', NULL, 1);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (95, 22, '多く', 'adverbial', 'ooku', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (96, 22, '多くなかった', 'past_negative', 'ookunakatta', NULL, 3);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (97, 22, '多ければ', 'conditional_ba', 'ookereba', NULL, NULL);
INSERT INTO word_forms (id, word_id, form, form_type, romaji, note, order_no) VALUES (98, 22, '多かったら', 'conditional_tara', 'ookattara', NULL, NULL);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('kana_words_id_seq', 20, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('kanji_words_id_seq', 3, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('line_tokens_id_seq', 54, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('questions_id_seq', 19, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('scenes_id_seq', 3, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('story_lines_id_seq', 10, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('word_forms_id_seq', 98, true);

-- Lanjutkan nomor id setelah data demo
SELECT pg_catalog.setval('words_id_seq', 32, true);

-- Soal kanji hasil generate: kanji_char dan hint (arti kanji); explanation kosong.
-- Soal setelah story tanpa hint/explanation (diisi admin; di demo kosong supaya kelihatan fallback).
UPDATE questions SET kanji_char = '水', hint = 'air' WHERE set_id = 'ex_m1_c' AND prompt->>'text' = '水';
UPDATE questions SET kanji_char = '飲', hint = 'minum' WHERE set_id = 'ex_m1_c' AND prompt->>'text' = '飲';
UPDATE questions SET kanji_char = '店', hint = 'toko' WHERE set_id = 'ex_m1_c' AND prompt->>'text' = '店';

-- Soal huruf kana hasil generate: hint = tip kana (masih kosong di data kana sekarang).
UPDATE questions q SET hint = k.tip FROM kana k WHERE q.kana_char = k.char;

COMMIT;
