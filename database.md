# Database Monogatari

Dokumen ini menjelaskan setiap tabel dan field di `schema.sql` (PostgreSQL). Semua tabel dibuat dari aplikasi Monogatari v1.1:

- **Konten** diambil dari `web/src/data.js`, yaitu bahan belajar yang sama untuk semua pengguna.
- **Data pengguna** diambil dari `web/src/engine.js`, yaitu data yang di v1.1 masih tersimpan di HP dengan nama `monogatari.v1`.

Kolom **Asal** menunjukkan dari mana field itu berasal di kode, supaya tim backend dan frontend bisa mencocokkan. Tanda *(baru)* berarti field itu belum ada di v1.1 dan ditambahkan untuk kebutuhan server, analisis, atau premium.

**Singkatan**
- **PK** (primary key): penanda unik tiap baris.
- **FK** (foreign key): kolom yang merujuk ke tabel lain.
- **UK** (unique): nilainya tidak boleh kembar.

## Daftar tabel

| Kelompok | Tabel | Jumlah |
|---|---|---|
| A. Konten: kurikulum & huruf | `phase`, `meeting`, `meeting_kanji`, `kana_group`, `kana`, `kanji`, `kanji_part`, `kanji_example`, `content_release` | 9 |
| B. Konten: kata, cerita & soal | `word`, `word_form`, `story`, `scene`, `story_line`, `line_token`, `exam_section`, `question_set`, `question` | 9 |
| C. Pengguna & belajar | `app_user`, `user_profile`, `user_meeting_progress`, `card`, `review_log`, `daily_activity`, `test_attempt`, `attempt_answer` | 8 |
| D. Premium & pembayaran | `plan`, `subscription`, `payment` | 3 |
| | **Total** | **29** |

**Siapa yang mengisi:**
- Kelompok A dan B diisi tim konten lewat `export-seed.mjs` atau endpoint admin, dan hanya dibaca oleh aplikasi.
- Kelompok C diisi aplikasi lewat `POST /sync`.
- Kelompok D diisi server saat ada pembayaran.

---

## A. Konten: kurikulum & huruf

### `phase`: fase kurikulum
Tiga tahap besar belajar: Hiragana, lalu Katakana, lalu Kanji. Ditampilkan di peta belajar beranda. Asal: `PHASES`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | smallint, PK | Nomor fase: 1, 2, 3 | urutan array |
| `name` | text | Nama fase, misalnya "Fase 1" | `PHASES[i][0]` |
| `subtitle` | text | Keterangan singkat: "Hiragana", "+ Katakana", "+ Kanji" | `PHASES[i][1]` |

### `meeting`: pertemuan (satu unit belajar)
Satu pertemuan berisi materi huruf atau kanji, satu cerita, latihan, dan kadang mini tes. Urutannya menentukan pertemuan mana yang terbuka. Asal: `MEETINGS` dan `COMING`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | text, PK | Kode pertemuan: `m1`, `m2`, …; `c1`, `c2` untuk yang segera hadir | `id` |
| `order_no` | smallint, UK | Urutan pertemuan. Pertemuan berikutnya baru terbuka kalau yang sebelumnya selesai | `no` |
| `phase_id` | smallint, FK → `phase` | Fase tempat pertemuan ini | `ph` (+1) |
| `title` | text | Judul yang tampil, misalnya "あ い う え お" atau "日 · 人" | `title` |
| `subtitle` | text | Keterangan tambahan untuk pertemuan yang segera hadir | `COMING.sub` |
| `learn_type -potentially deleted-` | text | Jenis materi: `kana` (huruf) atau `kanji`. Kosong untuk yang segera hadir | `learn.type` |
| `kana_group_key` | text, FK → `kana_group` | Kelompok huruf yang dipelajari (kalau `learn_type` = kana) | `learn.key` |
| `story_id` | text, FK → `story` | Cerita yang dibaca di pertemuan ini | `story` |
| `new_chars` | text | Huruf baru yang diberi warna merah di cerita, misalnya "あいうえお" | `mark` |
| `exercise_set_id` | text, FK → `question_set` | Kumpulan soal latihan pertemuan ini | `EXERCISES[id]` |
| `test_set_id` | text, FK → `question_set` | Mini tes yang terbuka setelah pertemuan ini (boleh kosong) | `test` |
| `status` | text | `draft` (belum tampil), `coming` (tampil sebagai "segera hadir"), `published` (bisa dipelajari) | *(baru)* |

### `meeting_kanji`: kanji yang diajarkan di pertemuan
Tabel penghubung, karena satu pertemuan bisa mengajarkan lebih dari satu kanji. Asal: `learn.keys`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `meeting_id` | text, PK, FK → `meeting` | Pertemuan | `id` |
| `kanji_char` | text, PK, FK → `kanji` | Kanji yang diajarkan | isi `learn.keys` |
| `order_no` | smallint | Urutan kanji ditampilkan | urutan array |

### `kana_group`: kelompok baris huruf
Satu baris lima huruf yang dipelajari bersama. Asal: kunci objek `KANA`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `key` | text, PK | Kode kelompok: `hira_a`, `hira_ka`, `kata_a`, … | kunci `KANA` |
| `script` | text | `hiragana` atau `katakana` | `script` |
| `row_char` | text | Huruf pertama baris, dipakai sebagai judul, misalnya "あ" | `row` |

### `kana`: huruf hiragana dan katakana
Isi materi huruf, juga bahan flashcard jenis `kana`. Asal: `KANA.*.list`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `char` | text, PK | Hurufnya, misalnya "か" | `list[i][0]` |
| `group_key` | text, FK → `kana_group` | Kelompok baris huruf ini | kunci `KANA` |
| `order_no` | smallint | Urutan dalam kelompok (1–5) | urutan array |
| `romaji` | text | Cara baca, misalnya "ka" | `list[i][1]` |
| `tip` | text | Cara mengingat bentuk atau bunyi huruf | `list[i][2]` |
| `example_word` | text | Kata contoh yang memakai huruf ini, misalnya "かさ" | `list[i][3]` |
| `example_gloss` | text | Bacaan dan arti kata contoh, misalnya "kasa · payung" | `list[i][4]` |

### `kanji`: materi kanji
Asal: `KANJI`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `char` | text, PK | Kanjinya, misalnya "日" | kunci `KANJI` |
| `meaning` | text | Arti dalam bahasa Indonesia, misalnya "matahari; hari" | `m` |
| `story` | text | Cerita pengingat asal-usul bentuk kanji | `story` |
| `example_sentence` | jsonb | Kalimat contoh dalam bentuk token (kata, furigana, romaji), formatnya sama dengan `line_token` | `s` |
| `example_translation` | text | Terjemahan kalimat contoh | `i` |
| `level` | text | Level, misalnya N5/N4 | *(baru)* |

### `kanji_part`: bagian pembentuk kanji
Asal: `KANJI.parts`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `kanji_char` | text, PK, FK → `kanji` | Kanji induk | kunci `KANJI` |
| `order_no` | smallint, PK | Urutan bagian | urutan array |
| `part` | text | Bentuk bagian, misalnya "日" | `parts[i][0]` |
| `note` | text | Penjelasan bagian, misalnya "gambar matahari" | `parts[i][1]` |

### `kanji_example`: contoh kata yang memakai kanji
Asal: `KANJI.ex`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `kanji_char` | text, PK, FK → `kanji` | Kanji induk | kunci `KANJI` |
| `order_no` | smallint, PK | Urutan contoh | urutan array |
| `word` | text | Kata contoh, misalnya "日本" | `ex[i][0]` |
| `reading` | text | Bacaan kana, "にほん" | `ex[i][1]` |
| `romaji` | text | "nihon" | `ex[i][2]` |
| `meaning` | text | Arti, "Jepang" | `ex[i][3]` |

### `content_release`: versi konten
Supaya aplikasi tahu kapan harus mengunduh ulang paket konten (`GET /content/version`). *(baru)*

| Field | Tipe | Fungsi |
|---|---|---|
| `version` | integer, PK | Nomor versi. Naik setiap kali konten baru diimpor |
| `released_at` | timestamptz | Waktu versi dirilis |
| `note` | text | Catatan perubahan, misalnya "Tambah pertemuan 7–9" |

---

## B. Konten: kata, cerita & soal

### `word`: kosakata dan ungkapan
Kata yang bisa diketuk di cerita dan menjadi flashcard jenis `word`. Asal: `WORDS`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | text, PK | Kode kata, misalnya `ohayou`. Dipakai oleh token cerita, soal, dan kartu | kunci `WORDS` |
| `text` | text | Bentuk tulisan yang tampil, misalnya "おはよう ございます" | `w` |
| `reading` | text | Bacaan kana | `kana` |
| `romaji` | text | Romaji, misalnya "ohayou gozaimasu" | `r` |
| `category` | char(1) | `k` = kotoba/kosakata (sorotan kuning), `g` = bunpo/unsur tata bahasa (sorotan biru) | `k` |
| `meaning` | text | Arti bahasa Indonesia | `m` |
| `usage_note` | text | Kapan dan ke siapa kata ini dipakai | `u` |
| `extra_note` | text | Catatan tambahan atau kesalahan umum, ditampilkan di belakang kartu | `c` |
| `pos` | text | Jenis kata dari JMdict: `v1`, `v5k`, `adj-i`, `n`, `exp` | *(baru, dari JMdict)* |
| `level` | text | Level, misalnya N5/N4 | *(baru)* |
| `jmdict_id` | integer | Nomor entri JMdict, untuk memperbarui data dari kamus | *(baru)* |

### `word_form`: bentuk lain dari kata
Konjugasi dan penulisan lain, hasil skrip `tools/jmdict`. Dipakai importer untuk mengenali kata di cerita, misalnya 食べました dikenali sebagai 食べる. *(baru)*

| Field | Tipe | Fungsi |
|---|---|---|
| `word_id` | text, PK, FK → `word` | Kata bakunya |
| `form` | text, PK | Bentuk lain, misalnya "食べます", "食べて", "食べない" |
| `form_type` | text | Jenis bentuk, misalnya `masu` |
| `romaji` | text, NULL | Romaji bentuk kata, misalnya `tabemasu` |
| `note` | text, NULL | Catatan penggunaan bentuk |
| `order_no` | smallint, NULL | Urutan tampil di aplikasi |

### `story`: cerita
Asal: `STORIES`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | text, PK | Kode cerita: `s1`, `s2`, … | kunci `STORIES` |
| `title` | text | Judul, misalnya "Tetangga baru" | `title` |
| `tag` | text | Label tema: `harian` atau `kerja` | `tag` |
| `series` | text | Nama seri kalau ceritanya bersambung, misalnya "Hari pertama di pabrik" | `series` (tanpa "Part") |
| `part_no` | smallint | Nomor bagian dalam seri | angka "Part N" di `series` |
| `tip` | text | Catatan bahasa atau budaya yang tampil setelah cerita | `tip` |
| `image` | text | Nama file ilustrasi Irasutoya di folder `img`, misalnya `s1_hikkoshi` | `STORY_ART` di `art.js` |

### `scene`: adegan
Satu cerita terdiri dari beberapa adegan dengan tempat berbeda. Asal: `STORIES.*.scenes`. Field `cast` dari v1.1 tidak dipindahkan karena sudah diganti gambar Irasutoya.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | serial, PK | Nomor unik adegan | dibuat otomatis |
| `story_id` | text, FK → `story` | Cerita induk | kunci `STORIES` |
| `order_no` | smallint | Urutan adegan | urutan array |
| `bg` | text | Kode latar: `pagi`, `stasiun`, `kantin`, `toko`, … Menentukan warna latar dan ikon | `bg` |
| `caption` | text | Keterangan tempat yang tampil di ilustrasi, misalnya "Depan rumah · pagi" | `cap` |

### `story_line`: satu dialog
Satu baris dialog, ditampilkan satu per ketukan. Asal: `scenes.lines`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | serial, PK | Nomor unik dialog | dibuat otomatis |
| `scene_id` | integer, FK → `scene` | Adegan tempat dialog ini | — |
| `order_no` | smallint | Urutan dialog | urutan array |
| `speaker` | text | Nama pembicara. Kalau "Kamu", gelembungnya tampil di sisi pengguna | `s` |
| `translation` | text | Terjemahan bahasa Indonesia | `i` |

Kalimat Jepangnya tidak disimpan utuh di sini, tetapi dipecah per kata di `line_token`.

### `line_token`: kata dalam dialog
Supaya setiap kata bisa punya romaji dan furigana sendiri, dan bisa diketuk untuk melihat arti. Asal: `lines.q` (fungsi `T()`, `F()`, `P`, `C` di `data.js`).

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | serial, PK | Nomor unik token | dibuat otomatis |
| `line_id` | integer, FK → `story_line` | Dialog induk | — |
| `order_no` | smallint | Urutan kata dalam kalimat | urutan array |
| `surface` | text | Tulisan yang tampil, misalnya "おはよう" atau "。" | `t` |
| `furigana` | text | Bacaan kecil di atas kanji (hanya untuk kanji) | `f` |
| `romaji` | text | Romaji di bawah kata. Kosong untuk tanda baca | `r` |
| `word_id` | text, FK → `word` | Kata yang terhubung. Bisa diketuk dan jadi flashcard. Kosong untuk tanda baca. Beberapa token boleh menunjuk ke kata yang sama (おはよう + ございます → `ohayou`) | `w` |

### `exam_section`: bagian ujian
Bagian ujian beserta batas nilainya, dipakai untuk menilai simulasi. *(baru, dari `SIM_SECTIONS`)*

| Field | Tipe | Fungsi |
|---|---|---|
| `id` | serial, PK | Nomor unik |
| `exam` | text | `JFT-Basic` atau `JLPT N4` |
| `order_no` | smallint | Urutan bagian dalam ujian |
| `name` | text | Nama bagian, misalnya "Huruf & Kosakata", "Mendengar" |
| `max_score` | integer | Nilai maksimal bagian (JLPT N4: 120 dan 60). Kosong untuk JFT |
| `pass_mark` | integer | Nilai minimal bagian (JLPT N4: 38 dan 19). Kosong untuk JFT |

`exam` dan `order_no` bersama-sama harus unik.

### `question_set`: kumpulan soal
Satu tabel untuk tiga jenis: latihan per pertemuan, mini tes, dan simulasi. Asal: `EXERCISES`, `MINITEST`, `SIMULASI`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | text, PK | Kode set: `ex_m1` (latihan), `t1` (mini tes), `sim_jft_1` (simulasi) | kunci objek |
| `kind` | text | `latihan`, `minitest`, atau `simulasi` | jenis objek |
| `exam` | text | Ujian yang dituju (hanya untuk simulasi) | *(baru)* |
| `title` | text | Judul yang tampil, misalnya "Mini tes Fase 1 · Hiragana" | `MINITEST.*.title` |
| `time_limit_sec` | integer | Batas waktu dalam detik. Simulasi: 900 (15 menit) | konstanta di `main.js` |
| `is_premium` | boolean | `true` kalau set ini hanya untuk pengguna premium | *(baru)* |

### `question`: satu soal
Bentuk soal di v1.1 berbeda-beda per jenis, jadi isi soal disimpan dalam JSON. Asal: item di `EXERCISES`, `MINITEST`, `SIMULASI`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | serial, PK | Nomor unik soal | dibuat otomatis |
| `set_id` | text, FK → `question_set` | Kumpulan soal induk | — |
| `section_id` | integer, FK → `exam_section` | Bagian ujian (hanya untuk simulasi) | `sec` |
| `order_no` | smallint | Urutan soal | urutan array |
| `type` | text | `choice` (pilihan ganda), `listen` (dengar lalu pilih), `order` (susun kalimat), `match` (pasangkan) | `t` |
| `label` | text | Perintah soal, misalnya "Pilih arti yang benar" | `lbl` |
| `prompt` | jsonb | Isi pertanyaan: token kalimat (`q`), ukuran huruf besar (`lg`), konteks dialog (`ctx`), teks yang diucapkan (`say`), kalimat Indonesia untuk soal susun (`id`) | `q`, `lg`, `ctx`, `say`, `id` |
| `options` | jsonb | Pilihan jawaban, potongan kata (`tiles`), atau pasangan kiri–kanan (`pairs`) | `o`, `tiles`, `pairs` |
| `answer` | jsonb | Jawaban benar: `{"index":0}`, `{"order":[…]}`, atau `{"pairs":[…]}` | `a`, `ans` |
| `explanation` | text | Pembahasan setelah menjawab. Di simulasi, hanya tampil untuk premium | `why` |
| `word_id` | text, FK → `word` | Kata utama yang diuji. Dipakai fitur "soal salah → flashcard" | *(baru, diambil dari token soal)* |

`set_id` dan `order_no` bersama-sama harus unik.

---

## C. Pengguna & belajar

### `app_user`: akun
| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | uuid, PK | ID pengguna, acak dan sulit ditebak | *(baru)* |
| `name` | text | Nama pengguna | *(baru)* |
| `email` | text, UK | Email untuk login | *(baru)* |
| `password_hash` | text | Password yang sudah di-hash (bcrypt/argon2). Password asli tidak pernah disimpan | *(baru)* |
| `created_at` | timestamptz | Tanggal daftar. Juga dipakai menghitung tahap bantuan otomatis: di bawah 28 hari Tahap 1, di bawah 90 hari Tahap 2, setelah itu Tahap 3 | `created` |
| `last_login_at` | timestamptz | Login terakhir | *(baru)* |

### `user_profile`: pilihan onboarding dan pengaturan
Relasinya 1–1 dengan `app_user`. Asal: `S.profile` dan beberapa penanda di state.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `user_id` | uuid, PK, FK → `app_user` | Pemilik profil | — |
| `exam` | text | Target ujian: `JFT-Basic` atau `JLPT N4`. Menentukan simulasi yang dipakai | `profile.target` |
| `exam_date` | date | Tanggal ujian, untuk hitung mundur. Untuk pengguna premium, juga membatasi jarak ulang FSRS supaya tidak lewat hari ujian | `profile.examDate` |
| `study_days` | text[] | Hari belajar pilihan, misalnya `{Sen,Rab,Jum}` | `profile.days` |
| `remind_at` | time | Jam pengingat, misalnya 19:00 | `profile.remindAt` |
| `heard_from` | text[] | Tahu Monogatari dari mana (data pemasaran) | `profile.source` |
| `help_stage` | smallint | Tahap bantuan yang dipilih manual (0–2). Kosong berarti otomatis dari `created_at` | `stageOverride` |
| `onboarded_at` | timestamptz | Waktu onboarding selesai | `onboarded` |
| `intro_seen` | boolean | Pengenalan kotoba dan bunpo sudah dilihat | `introSeen` |
| `tutorial_seen` | boolean | Tutorial flashcard sudah dilihat | `tutorialSeen` |
| `sim_free_used` | boolean | Jatah 1 kali simulasi gratis sudah dipakai | `simFreeUsed` |
| `updated_at` | timestamptz | Terakhir berubah, untuk sinkronisasi | *(baru)* |

### `user_meeting_progress`: progres per pertemuan
Asal: `S.meetings[id] = { learn, story, ex }`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `user_id` | uuid, PK, FK → `app_user` | Pengguna | — |
| `meeting_id` | text, PK, FK → `meeting` | Pertemuan | kunci `meetings` |
| `started_on` | date | Hari pertemuan pertama kali dibuka. Dipakai untuk batas 2 pertemuan baru per hari | `days[].started` |
| `learn_done_at` | timestamptz | Materi huruf atau kanji selesai | `learn = 1` |
| `story_done_at` | timestamptz | Cerita selesai dibaca | `story = 1` |
| `exercise_done_at` | timestamptz | Latihan selesai. Kalau ketiga kolom waktu terisi, pertemuan dianggap tuntas | `ex = 1` |
| `updated_at` | timestamptz | Terakhir berubah, untuk sinkronisasi | *(baru)* |

### `card`: kartu flashcard milik pengguna
Setiap pengguna punya salinan kartunya sendiri beserta status FSRS-nya. Kolom FSRS sama persis dengan objek `Card` di pustaka **ts-fsrs**, jadi tidak perlu dikonversi. Asal: `S.cards['word:ohayou'] = { kind, ref, front, back, added, fsrs }`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | bigserial, PK | Nomor unik kartu | *(baru)* |
| `user_id` | uuid, FK → `app_user` | Pemilik kartu | — |
| `card_key` | text | Kode kartu dari HP: `word:ohayou`, `kana:か`, `kanji:日`, `custom:…`. Dipakai saat sinkronisasi | kunci `cards` |
| `kind` | text | Jenis kartu: `word`, `kana`, `kanji`, `custom` | `kind` |
| `word_id` | text, FK → `word` | Isi kartu jenis `word` | `ref` |
| `kana_char` | text, FK → `kana` | Isi kartu jenis `kana` | `ref` |
| `kanji_char` | text, FK → `kanji` | Isi kartu jenis `kanji` | `ref` |
| `front` | text | Sisi depan kartu buatan sendiri (`custom`) | `front` |
| `back` | text | Sisi belakang kartu `custom` | `back` |
| `source` | text | Asal kartu: `meeting` (dari pertemuan), `sim_wrong` (soal simulasi yang salah), `custom` | *(baru)* |
| `source_meeting_id` | text, FK → `meeting` | Pertemuan asal kartu | *(baru)* |
| `added_at` | timestamptz | Waktu kartu dibuat. Kartu baru mulai muncul besok | `added` |
| `due` | timestamptz | **Kapan kartu harus diulang.** Kartu dengan `due` ≤ sekarang masuk "Flashcard hari ini" | `fsrs.due` |
| `stability` | real | Perkiraan lama ingatan bertahan, dalam hari. Kartu dianggap **dikuasai** kalau 21 hari atau lebih | `fsrs.stability` |
| `difficulty` | real | Tingkat sulit kartu bagi pengguna ini (1–10) | `fsrs.difficulty` |
| `elapsed_days` | integer | Hari sejak terakhir diulang | `fsrs.elapsed_days` |
| `scheduled_days` | integer | Jarak hari yang dijadwalkan FSRS | `fsrs.scheduled_days` |
| `learning_steps` | integer | Langkah belajar jangka pendek (di v1.1 selalu 0 karena short-term dimatikan) | `fsrs.learning_steps` |
| `reps` | integer | Berapa kali sudah diulang | `fsrs.reps` |
| `lapses` | integer | Berapa kali lupa setelah sebelumnya bisa | `fsrs.lapses` |
| `state` | smallint | Status FSRS: 0 New, 1 Learning, 2 Review, 3 Relearning | `fsrs.state` |
| `last_review` | timestamptz | Terakhir diulang | `fsrs.last_review` |
| `updated_at` | timestamptz | Terakhir berubah. Saat sinkronisasi, data dengan waktu paling baru yang dipakai | *(baru)* |
| `deleted_at` | timestamptz | Diisi kalau kartu dihapus, supaya ikut terhapus di HP lain | *(baru)* |

Aturan tambahan:
- `user_id` dan `card_key` bersama-sama harus unik, jadi satu pengguna tidak punya kartu kembar.
- Hanya kolom isi yang sesuai `kind` yang boleh terisi; kartu `custom` wajib punya `front` dan `back`.
- Ada indeks `(user_id, due)` supaya pencarian kartu hari ini cepat.

### `review_log`: riwayat setiap kali kartu diulang
Tabel ini hanya ditambah, tidak pernah diubah. Dipakai untuk statistik, pengujian hipotesis H3, dan menyesuaikan parameter FSRS nanti. Asal: `S.log.push({ id, r, at, help })`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | bigserial, PK | Nomor unik | *(baru)* |
| `user_id` | uuid, FK → `app_user` | Siapa yang mengulang | — |
| `card_id` | bigint, FK → `card` | Kartu yang diulang | `id` (card_key) |
| `client_id` | uuid, UK | ID buatan HP, supaya log yang terkirim dua kali saat sync ulang tidak tercatat dobel | *(baru)* |
| `rating` | smallint | Penilaian: 1 Lupa, 2 Sulit, 3 Bisa, 4 Mudah | `r` |
| `state_before` | smallint | Status kartu sebelum dinilai | *(baru)* |
| `elapsed_days` | integer | Jarak hari sejak review sebelumnya | *(baru)* |
| `scheduled_days` | integer | Jarak yang dijadwalkan setelah review ini | *(baru)* |
| `help_used` | boolean | Pengguna membuka bantuan (romaji atau arti) sebelum menjawab | `help` |
| `reviewed_at` | timestamptz | Waktu mengulang | `at` |

### `daily_activity`: ringkasan per hari
Asal: `S.days['2026-12-04'] = { reviews, fcDone, started }`.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `user_id` | uuid, PK, FK → `app_user` | Pengguna | — |
| `day` | date, PK | Tanggal | kunci `days` |
| `reviews_count` | integer | Jumlah kartu diulang hari itu, untuk grafik 7 hari di halaman Progres | `reviews` |
| `fc_done` | boolean | Flashcard hari ini sudah selesai. Kalau belum, materi baru masih terkunci | `fcDone` |
| `meetings_started` | text[] | ID pertemuan yang dimulai hari ini, untuk batas 2 per hari | `started` |
| `updated_at` | timestamptz | Terakhir berubah, untuk sinkronisasi | *(baru)* |

Streak (🔥) dihitung dari tabel ini: hari yang punya review atau pertemuan dianggap aktif.

### `test_attempt`: setiap kali mengerjakan mini tes atau simulasi
Asal: `S.tests.push({ kind, at, score, total })` untuk mini tes dan `({ kind:'sim', at, score, level })` untuk simulasi.

| Field | Tipe | Fungsi | Asal |
|---|---|---|---|
| `id` | bigserial, PK | Nomor unik | *(baru)* |
| `user_id` | uuid, FK → `app_user` | Siapa yang mengerjakan | — |
| `set_id` | text, FK → `question_set` | Set soal yang dikerjakan | `kind` |
| `client_id` | uuid, UK | ID buatan HP untuk mencegah data dobel | *(baru)* |
| `started_at` | timestamptz | Waktu mulai | *(baru)* |
| `finished_at` | timestamptz | Waktu selesai | `at` |
| `raw_score` | integer | Jumlah jawaban benar | `score` (mini tes) |
| `total` | integer | Jumlah soal | `total` |
| `scaled_score` | integer | Skor versi ujian: JFT 10–250, JLPT N4 0–180 | `score` (simulasi) |
| `level_result` | text | Hasil: `A1`, `A2.1`, `A2.2` (JFT) atau `Lulus`/`Belum lulus` (N4) | `level` |
| `section_scores` | jsonb | Nilai per bagian ujian, untuk analisis bagian lemah (premium) | *(baru)* |

### `attempt_answer`: jawaban per soal
Untuk pembahasan, analisis bagian lemah, dan fitur "soal salah → flashcard". *(baru)*

| Field | Tipe | Fungsi |
|---|---|---|
| `attempt_id` | bigint, PK, FK → `test_attempt` | Percobaan tes induk |
| `question_id` | integer, PK, FK → `question` | Soal yang dijawab |
| `chosen` | jsonb | Jawaban yang dipilih pengguna |
| `is_correct` | boolean | Benar atau salah |
| `time_ms` | integer | Lama menjawab dalam milidetik |
| `added_to_card` | boolean | Soal salah ini sudah dijadikan flashcard |

---

## D. Premium & pembayaran

Di v1.1, premium hanya berupa penanda `S.premium` di HP. Di versi server, status premium dihitung dari tabel `subscription`, yang hanya diubah oleh webhook payment gateway.

### `plan`: paket yang dijual
| Field | Tipe | Fungsi |
|---|---|---|
| `code` | text, PK | Kode paket: `exam_3m`, `monthly` |
| `name` | text | Nama paket, misalnya "Persiapan Ujian · 3 bulan" |
| `price` | integer | Harga dalam Rupiah: 99000 / 29000 |
| `duration_days` | integer | Lama aktif: 90 / 30 hari |
| `is_active` | boolean | Apakah paket masih dijual |

### `subscription`: langganan premium pengguna
| Field | Tipe | Fungsi |
|---|---|---|
| `id` | bigserial, PK | Nomor unik |
| `user_id` | uuid, FK → `app_user` | Pemilik langganan |
| `plan_code` | text, FK → `plan` | Paket yang dibeli |
| `status` | text | `active`, `expired`, atau `cancelled` |
| `start_at` | timestamptz | Mulai aktif |
| `end_at` | timestamptz | Berakhir. Pengguna dianggap premium kalau punya langganan `active` dengan `end_at` setelah sekarang |

### `payment`: transaksi pembayaran
| Field | Tipe | Fungsi |
|---|---|---|
| `id` | bigserial, PK | Nomor unik |
| `user_id` | uuid, FK → `app_user` | Pembayar |
| `plan_code` | text, FK → `plan` | Paket yang dibayar |
| `subscription_id` | bigint, FK → `subscription` | Langganan yang diaktifkan. Diisi setelah status `paid` |
| `gateway_order_id` | text, UK | Nomor transaksi di payment gateway (Midtrans/Xendit, mode sandbox) |
| `amount` | integer | Jumlah yang dibayar |
| `method` | text | Cara bayar: QRIS, e-wallet, virtual account |
| `status` | text | `pending`, `paid`, `failed`, atau `expired` |
| `created_at` | timestamptz | Waktu transaksi dibuat |
| `paid_at` | timestamptz | Waktu lunas |
| `raw_callback` | jsonb | Isi webhook asli dari gateway, untuk bukti dan pelacakan masalah |

---

## Ringkasan relasi

**Konten**
- `phase` 1–N `meeting`
- `kana_group` 1–N `kana`
- `kana_group` 1–N `meeting`
- `meeting` N–N `kanji` (lewat `meeting_kanji`)
- `kanji` 1–N `kanji_part`
- `kanji` 1–N `kanji_example`
- `story` 1–N `scene` 1–N `story_line` 1–N `line_token`
- `word` 1–N `line_token`
- `word` 1–N `word_form`
- `story` 1–N `meeting`
- `question_set` 1–N `question`
- `exam_section` 1–N `question`
- `word` 1–N `question`
- `question_set` 1–N `meeting` (sebagai latihan dan sebagai mini tes)

**Pengguna**
- `app_user` 1–1 `user_profile`
- `app_user` 1–N `user_meeting_progress`, `card`, `review_log`, `daily_activity`, `test_attempt`
- `meeting` 1–N `user_meeting_progress`
- `card` 1–N `review_log`
- `word` 1–N `card`, `kana` 1–N `card`, `kanji` 1–N `card`
- `question_set` 1–N `test_attempt`
- `test_attempt` 1–N `attempt_answer`
- `question` 1–N `attempt_answer`

**Premium**
- `plan` 1–N `subscription`
- `plan` 1–N `payment`
- `app_user` 1–N `subscription`
- `app_user` 1–N `payment`
- `subscription` 1–N `payment`

## Yang sengaja tidak disimpan di server
- `offset`: pengatur waktu di menu Pengaturan untuk uji coba ("Simulasi waktu +1/+7 hari"), hanya berlaku di HP.
- `cast` pada adegan: data tokoh gambar SVG lama, sudah diganti ilustrasi Irasutoya.
- File gambar Irasutoya: tetap disimpan di dalam aplikasi (folder `img`). Database hanya menyimpan nama filenya di `story.image`.
