# Database Monogatari

Dokumen ini mencatat skema PostgreSQL yang dibuat oleh migration aktif di
`migrations/`. Jika ada perbedaan, file migration adalah sumber kebenaran.
Tabel yang dihapus dari daftar migration aktif tidak termasuk dalam skema saat
ini.

## Ringkasan

| Kelompok | Tabel |
|---|---|
| Konten dan kamus | `phases`, `meetings`, `meeting_kanji`, `kana_groups`, `kana`, `kanji`, `kanji_parts`, `words`, `word_forms`, `sentences`, `kana_words`, `kanji_words`, `jmdict_entries`, `stories`, `scenes`, `story_lines`, `line_tokens`, `exam_sections`, `question_sets`, `questions` |
| Pengguna dan belajar | `users`, `user_profiles`, `user_meeting_progress`, `cards`, `review_logs`, `daily_activities`, `test_attempts`, `attempt_answers` |
| Premium dan pembayaran | `plans`, `subscriptions`, `payments` |
| **Jumlah** | **31 tabel** |

- Konten dan data kamus diimpor dari file build; relasi pembelajaran pengguna
  disimpan melalui API.
- `serial` menghasilkan `integer`; `bigserial` menghasilkan `bigint`.
- Kolom urutan bernama `order_no` menentukan urutan tampilan.
- `NULL` berarti nilainya opsional, kecuali kolom tersebut memiliki batasan lain.

## Konten dan kamus

### `phases` — fase kurikulum

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | smallint, PK | ID fase |
| `level` | text, NOT NULL | Nama/level fase |

Seed migration mengisi ID 1–4: `Hiragana`, `Katakana`, `a1`, `a2`.

### `meetings` — unit belajar

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | text, PK | ID tetap, misalnya `m1` |
| `order_no` | smallint, NOT NULL, UNIQUE | Urutan pertemuan |
| `phase_id` | smallint, NOT NULL, FK → `phases.id` | Fase kurikulum |
| `title` | text, NOT NULL | Judul |
| `subtitle` | text | Keterangan tambahan |
| `learn_type` | text, CHECK `kana` / `kanji` | Jenis materi |
| `kana_group_key` | text, FK → `kana_groups.key` | Kelompok kana, jika belajar kana |
| `story_id` | text, FK → `stories.id` | Cerita pertemuan |
| `new_chars` | text | Karakter baru yang ditandai |
| `exercise_set_id` | text, FK → `question_sets.id` | Set latihan |
| `status` | text, NOT NULL, default `draft`, CHECK `draft` / `coming` / `published` | Status publikasi |

Skema sekarang tidak memiliki `test_set_id`.

### `meeting_kanji` — kanji yang diajarkan di pertemuan

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `meeting_id` | text, PK bagian, FK → `meetings.id`, ON DELETE CASCADE | Pertemuan |
| `kanji_char` | text, PK bagian, FK → `kanji.char` | Kanji |
| `order_no` | smallint, NOT NULL | Urutan kanji |

PK gabungan: (`meeting_id`, `kanji_char`).

### `kana_groups` — kelompok kana

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `key` | text, PK | ID kelompok, misalnya `hira_a` |
| `script` | text, NOT NULL, CHECK `hiragana` / `katakana` | Aksara |
| `row_char` | text, NOT NULL | Karakter penanda baris |

### `kana` — huruf hiragana dan katakana

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `char` | text, PK | Karakter kana |
| `group_key` | text, NOT NULL, FK → `kana_groups.key` | Kelompok |
| `order_no` | smallint, NOT NULL | Posisi di kelompok |
| `romaji` | text, NOT NULL | Bacaan romaji |
| `tip` | text | Tip pengingat |
| `example_word` | text | Kata contoh |
| `example_gloss` | text | Bacaan/arti kata contoh |

`group_key` dan `order_no` memiliki batasan UNIQUE gabungan. Migration seed
mengisi 92 kana dasar dan 22 kelompok.

### `kanji` — materi kanji

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `char` | text, PK | Karakter kanji |
| `meaning` | text | Arti |
| `meaning_source` | text | Sumber arti, misalnya `human` atau `deepl` |
| `story` | text | Cerita pengingat |
| `reading_on_yomi` | text | Bacaan on'yomi |
| `reading_kun_yomi` | text | Bacaan kun'yomi |
| `note` | text | Catatan |

Skema tidak memiliki kolom `level`, kalimat contoh, atau tabel contoh kanji.

### `kanji_parts` — bagian pembentuk kanji

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `kanji_char` | text, PK bagian, FK → `kanji.char`, ON DELETE CASCADE | Kanji induk |
| `order_no` | smallint, PK bagian, NOT NULL | Urutan bagian |
| `part` | text, NOT NULL | Bentuk bagian |
| `note` | text | Keterangan bagian |

PK gabungan: (`kanji_char`, `order_no`).

### `words` — kata dan unsur tata bahasa

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID integer yang dibuat database |
| `text` | text, NOT NULL | Tulisan kata |
| `romaji` | text, NOT NULL | Romaji |
| `furigana` | text | Bacaan/furigana |
| `category` | char(1), NOT NULL, CHECK `k` / `g` | `k` = kosakata, `g` = tata bahasa |
| `meaning` | text | Arti |
| `meaning_source` | text | Sumber arti |
| `usage_note` | text | Catatan penggunaan |
| `extra_note` | text | Catatan tambahan |
| `pos` | text | Penanda part of speech dari JMdict |
| `jmdict_id` | integer | ID entri JMdict; bukan foreign key |

Tidak ada batasan UNIQUE pada `romaji` atau `jmdict_id`.

### `word_forms` — bentuk kata

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID bentuk |
| `word_id` | integer, NOT NULL, FK → `words.id`, ON DELETE CASCADE | Kata baku |
| `form` | text, NOT NULL | Bentuk tertulis |
| `form_type` | text, NOT NULL | Jenis konjugasi/bentuk |
| `romaji` | text | Romaji bentuk |
| `note` | text | Catatan bentuk |
| `order_no` | smallint | Urutan tampilan; NULL untuk bentuk yang bukan daftar utama |

`word_id` dan `form_type` memiliki batasan UNIQUE gabungan, sehingga satu kata
hanya memiliki satu baris per jenis bentuk. `form` dapat sama di beberapa jenis
bentuk. Kolom `form` memiliki indeks untuk pencarian berdasarkan bentuk.

### `sentences` — kalimat contoh per kata

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID kalimat |
| `word_id` | integer, NOT NULL, FK → `words.id`, ON DELETE CASCADE | Kata terkait |
| `sentence` | text, NOT NULL | Kalimat Jepang |
| `romaji` | text | Romaji kalimat |
| `meaning` | text | Terjemahan |

`word_id` dan `sentence` memiliki batasan UNIQUE gabungan. Kalimat yang sama
boleh dipakai oleh kata berbeda.

### `kana_words` — kata terkait kana

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID relasi |
| `char` | text, NOT NULL, FK → `kana.char`, ON DELETE CASCADE | Kana |
| `word_id` | integer, NOT NULL, FK → `words.id`, ON DELETE CASCADE | Kata |

Pasangan (`char`, `word_id`) UNIQUE. Isinya dikurasi manual.

### `kanji_words` — kata yang mengandung kanji

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID relasi |
| `char` | text, NOT NULL, FK → `kanji.char`, ON DELETE CASCADE | Kanji |
| `word_id` | integer, NOT NULL, FK → `words.id`, ON DELETE CASCADE | Kata |

Pasangan (`char`, `word_id`) UNIQUE.

### `jmdict_entries` — salinan entri JMdict

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | integer, PK | ID entri JMdict |
| `kanji` | text[], NOT NULL | Semua tulisan kanji |
| `kana` | text[], NOT NULL | Semua bacaan kana |
| `common` | boolean, NOT NULL | Apakah entri memiliki bentuk umum |
| `sense` | jsonb, NOT NULL | Data sense JMdict |
| `conjugation` | jsonb | Data konjugasi, jika tersedia |

Kolom `kanji` dan `kana` memiliki indeks GIN. `words.jmdict_id` sengaja tidak
menjadi FK agar isi kamus dapat diganti tanpa mengubah `words`.

### `stories` — cerita

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | text, PK | ID tetap, misalnya `s1` |
| `title` | text, NOT NULL | Judul |
| `tag` | text, CHECK `harian` / `kerja` | Tema |
| `series` | text | Nama seri |
| `part_no` | smallint | Nomor bagian seri |
| `tip` | text | Catatan bahasa/budaya |
| `image` | text | Nama file ilustrasi aplikasi |

### `scenes` — adegan dalam cerita

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID adegan |
| `story_id` | text, NOT NULL, FK → `stories.id`, ON DELETE CASCADE | Cerita induk |
| `order_no` | smallint, NOT NULL | Urutan adegan |
| `bg` | text | Kode latar |
| `caption` | text | Keterangan lokasi/waktu |

`story_id` dan `order_no` memiliki batasan UNIQUE gabungan.

### `story_lines` — dialog

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID dialog |
| `scene_id` | integer, NOT NULL, FK → `scenes.id`, ON DELETE CASCADE | Adegan |
| `order_no` | smallint, NOT NULL | Urutan dialog |
| `speaker` | text, NOT NULL | Pembicara |
| `translation` | text | Terjemahan bahasa Indonesia |

`scene_id` dan `order_no` memiliki batasan UNIQUE gabungan. Kalimat Jepang
disimpan sebagai beberapa baris `line_tokens`.

### `line_tokens` — token dalam dialog

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID token |
| `line_id` | integer, NOT NULL, FK → `story_lines.id`, ON DELETE CASCADE | Dialog |
| `order_no` | smallint, NOT NULL | Urutan token |
| `surface` | text, NOT NULL | Teks token |
| `furigana` | text | Bacaan kanji |
| `romaji` | text | Romaji token |
| `word_id` | integer, FK → `words.id` | Kata terkait; NULL jika tidak terhubung |

`line_id` dan `order_no` memiliki batasan UNIQUE gabungan.

### `exam_sections` — bagian ujian

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID bagian |
| `exam` | text, NOT NULL, CHECK `JFT-Basic` / `JLPT N4` | Jenis ujian |
| `order_no` | smallint, NOT NULL | Urutan bagian |
| `name` | text, NOT NULL | Nama bagian |
| `max_score` | integer | Nilai maksimum |
| `pass_mark` | integer | Nilai minimum lulus |

`exam` dan `order_no` memiliki batasan UNIQUE gabungan.

### `question_sets` — kumpulan soal

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | text, PK | ID set |
| `kind` | text, NOT NULL, CHECK `latihan` / `minitest` / `simulasi` | Jenis set |
| `exam` | text, CHECK `JFT-Basic` / `JLPT N4` | Target ujian |
| `title` | text | Judul |
| `time_limit_sec` | integer | Batas waktu dalam detik |
| `is_premium` | boolean, NOT NULL, default false | Apakah khusus premium |

### `questions` — soal

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | serial, PK | ID soal |
| `set_id` | text, NOT NULL, FK → `question_sets.id`, ON DELETE CASCADE | Set induk |
| `section_id` | integer, FK → `exam_sections.id` | Bagian ujian, jika ada |
| `order_no` | smallint, NOT NULL | Urutan soal |
| `type` | text, NOT NULL, CHECK `choice` / `listen` / `order` / `match` | Jenis soal |
| `label` | text | Instruksi |
| `prompt` | jsonb | Isi pertanyaan |
| `options` | jsonb | Pilihan atau data soal |
| `answer` | jsonb, NOT NULL | Jawaban benar |
| `explanation` | text | Pembahasan |
| `word_id` | integer, FK → `words.id` | Kata utama yang diuji |

`set_id` dan `order_no` memiliki batasan UNIQUE gabungan.

## Pengguna dan belajar

### `users` — akun

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | uuid, PK, default `gen_random_uuid()` | ID pengguna |
| `role` | text, NOT NULL, default `user` | Peran pengguna |
| `name` | text, NOT NULL | Nama |
| `email` | text, NOT NULL, UNIQUE | Email login |
| `password_hash` | text, NOT NULL | Password hasil hash |
| `tickets` | int, NOT NULL, default 0 | Jumlah tiket |
| `trial_taken` | boolean, NOT NULL, default false | Penanda trial |
| `created_at` | timestamptz, NOT NULL, default `now()` | Waktu daftar |
| `last_login_at` | timestamptz | Login terakhir |

Migration tidak menetapkan CHECK pada nilai `role`.

### `user_profiles` — pengaturan dan onboarding

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `user_id` | uuid, PK, FK → `users.id`, ON DELETE CASCADE | Pemilik profil |
| `exam` | text, CHECK `JFT-Basic` / `JLPT N4` | Target ujian |
| `exam_date` | date | Tanggal ujian |
| `study_days` | text[] | Hari belajar |
| `remind_at` | time | Jam pengingat |
| `heard_from` | text[] | Sumber mengetahui aplikasi |
| `help_stage` | smallint, CHECK 0–2 | Tahap bantuan override |
| `onboarded_at` | timestamptz | Waktu onboarding selesai |
| `intro_seen` | boolean, NOT NULL, default false | Pengenalan sudah dilihat |
| `tutorial_seen` | boolean, NOT NULL, default false | Tutorial sudah dilihat |
| `sim_free_used` | boolean, NOT NULL, default false | Simulasi gratis sudah digunakan |
| `updated_at` | timestamptz, NOT NULL, default `now()` | Waktu perubahan |

### `user_meeting_progress` — progres pertemuan pengguna

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `user_id` | uuid, PK bagian, FK → `users.id`, ON DELETE CASCADE | Pengguna |
| `meeting_id` | text, PK bagian, FK → `meetings.id` | Pertemuan |
| `started_on` | date, default `now()` | Hari mulai |
| `learn_done_at` | timestamptz | Materi selesai |
| `story_done_at` | timestamptz | Cerita selesai |
| `exercise_done_at` | timestamptz | Latihan selesai |
| `updated_at` | timestamptz, NOT NULL, default `now()` | Waktu perubahan |

PK gabungan: (`user_id`, `meeting_id`).

### `cards` — kartu belajar pengguna

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID kartu |
| `user_id` | uuid, NOT NULL, FK → `users.id`, ON DELETE CASCADE | Pemilik |
| `card_key` | text, NOT NULL | Kunci sinkronisasi |
| `kind` | text, NOT NULL, CHECK `word` / `kana` / `kanji` / `custom` | Jenis kartu |
| `word_id` | integer, FK → `words.id` | Referensi kata |
| `kana_char` | text, FK → `kana.char` | Referensi kana |
| `kanji_char` | text, FK → `kanji.char` | Referensi kanji |
| `source` | text, CHECK `meeting` / `sim_wrong` / `custom` | Sumber kartu |
| `source_meeting_id` | text, FK → `meetings.id` | Pertemuan sumber |
| `added_at` | timestamptz, NOT NULL, default `now()` | Waktu dibuat |
| `due` | timestamptz, NOT NULL | Jadwal review |
| `stability` | real, NOT NULL, default 0 | Stabilitas FSRS |
| `difficulty` | real, NOT NULL, default 0 | Kesulitan FSRS |
| `elapsed_days` | integer, NOT NULL, default 0 | Hari sejak review |
| `scheduled_days` | integer, NOT NULL, default 0 | Jarak review terjadwal |
| `learning_steps` | integer, NOT NULL, default 0 | Langkah belajar |
| `reps` | integer, NOT NULL, default 0 | Jumlah review |
| `lapses` | integer, NOT NULL, default 0 | Jumlah lupa |
| `state` | smallint, NOT NULL, default 0, CHECK 0–3 | Status FSRS |
| `last_review` | timestamptz | Review terakhir |
| `updated_at` | timestamptz, NOT NULL, default `now()` | Waktu perubahan |
| `deleted_at` | timestamptz | Penanda penghapusan |

`user_id` dan `card_key` UNIQUE. CHECK konsistensi isi saat ini hanya
mengizinkan referensi kata, kana, atau kanji yang sesuai `kind`; tidak ada
kolom `front` / `back` untuk kartu custom.

### `review_logs` — riwayat review

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID log |
| `user_id` | uuid, NOT NULL, FK → `users.id`, ON DELETE CASCADE | Pengguna |
| `card_id` | bigint, NOT NULL, FK → `cards.id`, ON DELETE CASCADE | Kartu |
| `client_id` | uuid, NOT NULL, UNIQUE | ID idempoten dari klien |
| `rating` | smallint, NOT NULL, CHECK 1–4 | Nilai review |
| `state_before` | smallint, CHECK 0–3 | Status sebelum review |
| `elapsed_days` | integer | Jarak review sebelumnya |
| `scheduled_days` | integer | Jarak review sesudahnya |
| `help_used` | boolean, NOT NULL, default false | Apakah bantuan digunakan |
| `reviewed_at` | timestamptz, NOT NULL | Waktu review |

### `daily_activities` — aktivitas harian

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `user_id` | uuid, PK bagian, FK → `users.id`, ON DELETE CASCADE | Pengguna |
| `day` | date, PK bagian, NOT NULL | Tanggal |
| `reviews_count` | integer, NOT NULL, default 0 | Jumlah review |
| `fc_done` | boolean, NOT NULL, default false | Flashcard hari itu selesai |
| `meetings_started` | text[], NOT NULL, default `{}` | Pertemuan yang dimulai |
| `updated_at` | timestamptz, NOT NULL, default `now()` | Waktu perubahan |

PK gabungan: (`user_id`, `day`).

### `test_attempts` — percobaan tes

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID percobaan |
| `user_id` | uuid, NOT NULL, FK → `users.id`, ON DELETE CASCADE | Pengguna |
| `set_id` | text, NOT NULL, FK → `question_sets.id` | Set soal |
| `client_id` | uuid, NOT NULL, UNIQUE | ID idempoten dari klien |
| `started_at` | timestamptz | Waktu mulai |
| `finished_at` | timestamptz | Waktu selesai |
| `raw_score` | integer | Skor mentah |
| `total` | integer | Jumlah soal |
| `scaled_score` | integer | Skor terskala |
| `level_result` | text | Hasil level |
| `section_scores` | jsonb | Skor per bagian |

### `attempt_answers` — jawaban per soal dalam tes

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `attempt_id` | bigint, PK bagian, FK → `test_attempts.id`, ON DELETE CASCADE | Percobaan |
| `question_id` | integer, PK bagian, FK → `questions.id` | Soal |
| `chosen` | jsonb | Jawaban pilihan pengguna |
| `is_correct` | boolean, NOT NULL | Benar atau salah |
| `time_ms` | integer | Waktu menjawab |
| `added_to_card` | boolean, NOT NULL, default false | Apakah sudah dijadikan kartu |

PK gabungan: (`attempt_id`, `question_id`).

## Premium dan pembayaran

### `plans` — paket

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `code` | text, PK | Kode paket |
| `name` | text, NOT NULL | Nama paket |
| `price` | integer, NOT NULL | Harga Rupiah |
| `extra_ticket` | integer, NOT NULL, default 0 | Tiket tambahan |
| `duration_days` | integer, NOT NULL | Durasi |
| `is_active` | boolean, NOT NULL, default true | Status penjualan |

Seed saat ini: `prem-1`, `prem-2`, `prem-3`, dan `trial`.

### `subscriptions` — langganan pengguna

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID langganan |
| `user_id` | uuid, NOT NULL, FK → `users.id`, ON DELETE CASCADE | Pemilik |
| `plan_code` | text, NOT NULL, FK → `plans.code` | Paket |
| `status` | text, NOT NULL, CHECK `active` / `expired` / `cancelled` | Status |
| `start_at` | timestamptz, NOT NULL | Mulai |
| `end_at` | timestamptz, NOT NULL | Berakhir |

### `payments` — transaksi pembayaran

| Kolom | Tipe / batasan | Keterangan |
|---|---|---|
| `id` | bigserial, PK | ID pembayaran |
| `user_id` | uuid, NOT NULL, FK → `users.id`, ON DELETE CASCADE | Pembayar |
| `plan_code` | text, NOT NULL, FK → `plans.code` | Paket |
| `subscription_id` | bigint, FK → `subscriptions.id` | Langganan terkait |
| `gateway_order_id` | text, NOT NULL, UNIQUE | ID order payment gateway |
| `amount` | integer, NOT NULL | Jumlah pembayaran |
| `method` | text | Metode pembayaran |
| `status` | text, NOT NULL, CHECK `pending` / `paid` / `failed` / `expired` | Status transaksi |
| `created_at` | timestamptz, NOT NULL, default `now()` | Waktu dibuat |
| `paid_at` | timestamptz | Waktu dibayar |
| `raw_callback` | jsonb | Payload callback gateway |

## Relasi utama

- `phases` 1–N `meetings`; `meetings` N–N `kanji` melalui `meeting_kanji`.
- `kana_groups` 1–N `kana` dan 1–N `meetings`.
- `stories` 1–N `scenes` 1–N `story_lines` 1–N `line_tokens`.
- `words` 1–N `word_forms`, `sentences`, dan `line_tokens`.
- `words` N–N `kana` melalui `kana_words`; `words` N–N `kanji` melalui
  `kanji_words`.
- `question_sets` 1–N `questions` dan 1–N `test_attempts`.
- `exam_sections` 1–N `questions`; `words` 1–N `questions`.
- `users` 1–1 `user_profiles`; `users` 1–N progres, kartu, log review,
  aktivitas, percobaan tes, langganan, dan pembayaran.
- `cards` 1–N `review_logs`; `test_attempts` 1–N `attempt_answers`.
- `plans` 1–N `subscriptions` dan `payments`; `subscriptions` 1–N `payments`.

## Catatan skema

- Kolom `words.id` adalah ID integer database; kolom `words.romaji` menyimpan
  romaji dan tidak menjadi kunci unik.
- `line_tokens.word_id`, `questions.word_id`, dan `cards.word_id` merujuk ke
  `words.id`.
- Gambar cerita disimpan di aplikasi; `stories.image` hanya menyimpan nama
  file.
- Tabel `kanji_examples` dan `content_releases` tidak ada di migration aktif.
- Migration data kana mengisi `tip`, `example_word`, dan `example_gloss` sebagai
  NULL agar konten tersebut dapat diisi tim materi.
