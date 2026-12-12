# AGENTS.md — Backend Monogatari

Panduan untuk AI coding assistant (GitHub Copilot, dll.) yang membantu di repository ini.
Baca seluruh file ini sebelum menulis atau mengubah kode.

---

## 1. Cara membantu

- **Jawab dalam bahasa Indonesia yang sederhana.** Istilah teknis boleh tetap bahasa Inggris.
- **Pemilik repo sedang belajar Fastify** (sebelumnya terbiasa Express). Jelaskan *kenapa*, bukan hanya *apa*. Kalau relevan, bandingkan dengan padanan di Express.
- **Kerjakan sedikit demi sedikit.** Kalau diminta satu bagian (misalnya "schema saja" atau "handler saja"), berikan bagian itu saja. Jangan menulis ulang seluruh modul tanpa diminta.
- **Ikuti pola yang sudah ada** di repo (lihat bagian 4–6). Jangan memperkenalkan pola, library, atau struktur baru tanpa bertanya.
- **Jangan mengarang data.** Konten pelajaran (tip huruf, cerita, arti kata, soal) ditulis tim konten. Kalau butuh contoh, tandai jelas sebagai contoh.
- **Jangan menambah dependency tanpa bertanya.**
- Setelah mengubah kode TypeScript, sarankan `npm run typecheck`. `npm run dev` (tsx) **tidak** mengecek tipe.

---

## 2. Tentang proyek

**Monogatari** (物語 = "cerita") adalah aplikasi B2C pendamping belajar dan mengingat bahasa Jepang untuk calon pekerja Indonesia ke Jepang (Tokutei Ginou) yang menyiapkan **JFT-Basic** atau **JLPT N4**. Tugas akhir tim **JPengu** (PM, Data Analyst, Backend, Frontend).

- Belajar per **pertemuan** (meeting): materi kana/kanji → cerita gaya visual novel → latihan. Kadang ada mini tes.
- **Flashcard dengan FSRS** (pustaka `ts-fsrs`). **FSRS dihitung di aplikasi (HP), server hanya menyimpan hasilnya.**
- Model **freemium**: premium = simulasi tanpa batas, pembahasan, analisis bagian lemah, rencana belajar.
- Aplikasi (frontend) adalah web app di dalam WebView Android dan **harus tetap jalan offline**.

---

## 3. Stack & perintah

| Bagian | Pilihan |
|---|---|
| Runtime | Node.js ≥ 20.11 (dipakai 22), ESM (`"type": "module"`) |
| Bahasa | TypeScript strict (`tsc` untuk build, `tsx` untuk dev) |
| Framework | Fastify 5 |
| Routing | `@fastify/autoload` (folder = URL) |
| Validasi & tipe | TypeBox (`typebox`) + `@fastify/type-provider-typebox` |
| Database | PostgreSQL 18 (Docker) + `pg` + `@fastify/postgres` |
| Config | `@fastify/env` → `app.config` |
| Error helper | `@fastify/sensible` → `app.httpErrors`, `reply.notFound()` |
| Auth | `@fastify/jwt` + `bcryptjs` |
| Migrasi | `ley` (file migrasi TypeScript, dijalankan lewat `tsx`) |
| Tes | `node:test` lewat `tsx` |

```bash
docker compose up -d            # nyalakan PostgreSQL
npm run dev                     # development (restart otomatis)
npm run typecheck               # cek tipe SEMUA file (src, test, migrations, scripts)
npm test
npm run build && npm start      # build ke dist/ lalu jalankan

npm run migrate:create -- create-xxx-table
npm run migrate:status
npm run migrate:up              # semua yang belum
npm run migrate:down            # satu terakhir  (-- --all untuk semua)
```

- `tsconfig.json` dipakai editor & typecheck (`noEmit`, mencakup semua folder).
- `tsconfig.build.json` dipakai build (hanya `src` → `dist`).
- Import antar file memakai ekstensi `.js` walaupun filenya `.ts` (aturan `NodeNext`).

### Environment (`.env`, tidak di-commit)

```
NODE_ENV, HOST, PORT
DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME   # dipakai Docker Compose DAN Fastify
JWT_SECRET (min. 32 karakter), JWT_EXPIRES_IN (default 30d)
```

Kalau menambah variabel: tambahkan di `envSchema` (`src/app.ts`) **dan** di `config` pada `src/types/fastify.d.ts`. Ingat `required` berada sejajar `properties`, bukan di dalamnya.

---

## 4. Struktur folder

```
src/
├── app.ts              # rakit app: env → plugins (autoload) → routes (autoload, prefix /api)
├── server.ts           # hanya listen
├── types/fastify.d.ts  # module augmentation: app.config, config.public, payload JWT
├── plugins/            # fasilitas global, SEMUA dibungkus fastify-plugin (fp)
│   ├── db.ts           # app.pg
│   ├── sensible.ts     # app.httpErrors
│   ├── jwt.ts          # app.jwt.sign, req.jwtVerify
│   └── auth.ts         # app.authenticate, app.requirePremium  (dependencies: sensible, jwt, db)
├── routes/             # dimuat autoload; nama folder = bagian URL
│   ├── health/
│   └── v1/
│       ├── autohooks.ts          # wajib login untuk semua /api/v1/** (kecuali config.public)
│       ├── auth/  me/  profile/  kana-groups/  question-sets/ ...
│       └── premium/autohooks.ts  # tambahan: wajib premium
└── modules/<fitur>/    # logika per fitur
    ├── <fitur>.schema.ts
    ├── <fitur>.service.ts
    └── <fitur>.handler.ts
migrations/             # file migrasi ley (00001-xxx.ts, ...)
scripts/create-migration.ts
db/seed-demo.sql        # data contoh untuk development (JANGAN di produksi)
docs/                   # api-design.md, dll.
```

### Aturan autoload (sering bikin bingung)

- Opsi wajib di `app.ts` (sejajar `dir`, **bukan** di dalam `options`):
  `routeParams: true`, `autoHooks: true`, `cascadeHooks: true`, `options: { prefix: "/api" }`.
- `routes/v1/stories/index.ts` → `/api/v1/stories`. Folder `_id` → `:id`.
- **Kalau sebuah folder punya `index.ts`, file lain di folder yang sama diabaikan tanpa error.** Subfolder tetap dimuat.
- Nama file selain `index.ts` tidak memengaruhi URL. URL = folder + path di `app.get("/...")`.
- `autohooks.ts` = middleware untuk folder itu (seperti `router.use()` di Express). Harus berada **di dalam `routes/`**, bukan di folder lain.
- Cek route yang terdaftar: `await app.ready(); console.log(app.printRoutes({ commonPrefix: false }))`.

---

## 5. Pola kode (WAJIB diikuti)

Alur satu request:
```
route (path + schema) → autohooks (login/premium) → handler (bongkar req) → service (logika + SQL) → DB
```

### Route (`routes/v1/<fitur>/index.ts`)
- Hanya "kabel": path, schema, dan handler. Tidak ada logika.
- Rakit di sini: `const handler = createXHandler(createXService(app, ...deps))`.
- **Selalu** tulis `schema.response` di dalam `response: { 200: ... }`. Schema response juga menyaring field (mencegah `password_hash` bocor).
- Route publik: `config: { public: true }`. Selain itu otomatis wajib login.
- Method: `GET` ambil, `POST` buat baru / aksi (`/sync`), `PATCH` ubah sebagian, `PUT` ganti seluruh, `DELETE` hapus.

### Handler (`<fitur>.handler.ts`)
- Bentuk: `export function createXHandler(service: XService) { return { ... } }`.
- Ambil data dari `req` (`req.body`, `req.params`, `req.user.sub`), panggil service, **`return`** hasilnya.
- Pakai `reply` hanya untuk status selain 200: `reply.code(201).send(...)`.
- Tipe request manual: `FastifyRequest<{ Body: XBody; Params: XParams; Querystring: XQuery }>`.
- **Id user selalu dari `req.user.sub` (token). Jangan pernah dari body.**

### Service (`<fitur>.service.ts`)
- Bentuk: `export function createXService(app: FastifyInstance, ...deps) { return { ... } }` + `export type XService = ReturnType<typeof createXService>`.
- **Menerima data (id, body), bukan `req`.** Tidak tahu soal HTTP.
- Service lain dioper sebagai parameter (contoh: `createUserService(app, subscriptions)`). Arah panggilan satu arah, tidak boleh saling panggil.
- Tipe baris DB `XRow` (snake_case, persis kolom di `SELECT`/`RETURNING`) + fungsi `toX(row)` → bentuk API (camelCase).
  - 1 baris → 1 objek: `rows.map(toX)`.
  - Banyak baris → 1 objek (hasil JOIN, mis. set + soal): `toXSet(rows)` mengambil data induk dari `rows[0]`, anak dari `rows.map(toChild)`.
- **"Tidak ditemukan" = `throw app.httpErrors.notFound(...)`, bukan `return null`.**
- Cek kosong pakai `rows.length === 0` atau `const row = rows[0]; if (!row) ...`. **`rows` selalu array**, jadi `!rows` tidak pernah benar.
- Generic query = tipe **satu baris**: `app.pg.query<XRow>(...)` → `rows: XRow[]`.
- Transaksi: `app.pg.transact(async (client) => { ... })`.
- Tangkap unique violation: `err.code === '23505'` → `conflict()`.

### Schema (`<fitur>.schema.ts`)
- TypeBox, ekspor nilai dan tipe dengan nama sama:
  ```ts
  export const User = Type.Object({ ... });
  export type User = Static<typeof User>;
  ```
- Field API **camelCase**. Kolom DB boleh NULL → `Type.Union([X, Type.Null()])`.
- Pilihan tetap → `Type.Union([Type.Literal("a"), Type.Literal("b")])`.
- Body: `{ additionalProperties: false }`; field opsional `Type.Optional(...)`. (Catatan: Fastify **membuang** field asing, bukan menolak.)
- Gabung schema: `Type.Object({ ...User.properties, premium: PremiumStatus })`.
- Kolom `jsonb` yang bentuknya bervariasi → `Type.Unknown()`.

### Error
Pakai `app.httpErrors.*` di service (atau `req.server.httpErrors`, atau `import { httpErrors } from "@fastify/sensible"`).
400 badRequest · 401 unauthorized · 402 paymentRequired · 403 forbidden · 404 notFound · 409 conflict · 429 tooManyRequests.
Format response error selalu `{ statusCode, error, message }`.

---

## 6. Database

### Konvensi
- **Nama tabel jamak**: `users`, `user_profiles`, `meetings`, `stories`, `scenes`, `story_lines`, `line_tokens`, `words`, `word_forms`, `kana_groups`, `kana`, `kanji`, `kanji_parts`, `kanji_examples`, `meeting_kanji`, `phases`, `question_sets`, `questions`, `exam_sections`, `content_releases`, `user_meeting_progress`, `cards`, `review_logs`, `daily_activities`, `test_attempts`, `attempt_answers`, `plans`, `subscriptions`, `payments`.
  ⚠️ Cek nama tabel aktivitas harian di migrasi: seharusnya `daily_activities` (pernah ada typo `daily_activites`).
- Kolom snake_case. Rancangan lengkap ada di `database.md`.
- Id:
  - `users.id` uuid (`gen_random_uuid()`); `users.role` `'user' | 'admin'` default `'user'`.
  - Konten memakai id teks tetap: meeting `m1`, `m2`… (pertemuan belum terbit tetap `m<angka>` dengan `status = 'coming'`), story `s1`, question set `ex_m1` / `t1` / `sim_jft_1`, word `ohayou`, kana group `hira_a` / `kata_ka`.
  - `bigserial` (mis. `subscriptions.id`) dikembalikan `pg` sebagai **string**.
- Kolom urutan bernama `order_no` → **selalu `ORDER BY order_no`**.

### Jebakan tipe dari `pg`
| Kolom | Nilai di JS | Catatan |
|---|---|---|
| `timestamptz` | `Date` | Ke API: `.toISOString()` |
| `date` | `Date` (tengah malam waktu lokal) | **Jangan `.toISOString()`** (mundur 1 hari di WIB). Pakai helper `toDateOnly()` (getFullYear/getMonth/getDate) |
| `time` | `"19:00:00"` | Potong ke `"HH:MM"` dengan `.slice(0, 5)` |
| `text[]` | `string[]` | |
| `jsonb` | objek/array JS | Teruskan apa adanya |
| `bigint` | `string` | |

### Pola query
- Ambil banyak sekaligus: `WHERE x = ANY($1)` dengan array → **hindari N+1** (query di dalam loop).
- Upsert: `INSERT ... ON CONFLICT (key) DO UPDATE SET col = COALESCE(EXCLUDED.col, tabel.col)`.
- Update sebagian: `COALESCE($n, kolom)` (keterbatasan: `null` tidak bisa mengosongkan kolom).
- Alias camelCase di SQL boleh (`created_at AS "createdAt"`), tapi pola utama repo ini adalah `XRow` + `toX()`.
- Selalu placeholder `$1, $2, ...`. Jangan menyusun SQL dari input user.

### Migrasi (ley)
- File di `migrations/`, dibuat dengan `npm run migrate:create -- nama`. Nama `create-<nama>-table` otomatis berisi template `CREATE TABLE` / `DROP TABLE`.
- Isi kolom sebelum `migrate:up` (PostgreSQL menerima tabel tanpa kolom).
- **Jangan mengedit migrasi yang sudah dijalankan orang lain.** Buat migrasi baru.
- Selalu isi `down()`.
- Satu kali `migrate:up` = satu transaksi.
- Ley menyimpan riwayat di tabel `migrations`. Jangan dihapus manual.
- Data contoh: `db/seed-demo.sql` (akun demo password `demo12345`: `budi@example.com` gratis, `sari@example.com` premium). Jalankan di database yang baru dimigrasi.

---

## 7. Auth & akses

- Token JWT: payload `{ sub: userId }` saja. **Jangan** menaruh role, status premium, email, atau data rahasia di token.
- `routes/v1/autohooks.ts` memanggil `app.authenticate` (→ `req.jwtVerify()`), lalu `req.user.sub` terisi. Route dengan `config.public` dilewati.
- `app.requirePremium` mengecek tabel `subscriptions` (`status = 'active' AND end_at > now()`), dipasang di `routes/v1/premium/autohooks.ts`.
- Admin: kolom `users.role`. Penjaga admin (`requireAdmin`) dicek ke DB, dipasang di `routes/v1/admin/autohooks.ts`.
- Register: email di-lowercase, password bcrypt (cost 10), buat baris `users` + `user_profiles` dalam satu transaksi.
- Login: pesan error sama untuk email/password salah.
- Frontend menyimpan token di secure storage dan mengirimnya lewat header `Authorization: Bearer <token>` (bukan cookie).

---

## 8. Arsitektur data aplikasi

- **Konten (server → HP)**: `GET /v1/content/version` dipanggil setiap aplikasi dibuka (kecil). Kalau versi naik, aplikasi mengunduh `GET /v1/content` (semua konten sekaligus, `ContentBundle`) dan menyimpannya untuk offline.
  - Paket tidak berisi set soal premium; pembahasan simulasi hanya untuk premium.
  - Meeting `status = 'draft'` tidak ikut paket.
- **Data belajar (HP → server)**: `POST /v1/sync`.
  - `profile`, `meetingProgress`, `cards`, `dailyActivity`: menang yang `updatedAt` paling baru.
  - `reviewLogs`, `testAttempts`: hanya ditambah, idempoten lewat `clientId`.
  - Kartu dihapus = isi `deleted_at`; dicocokkan lewat `card_key` + `user_id`.
- **Content service** hanya merangkai: memanggil service `meeting`, `kana`, `kanji`, `word`, `story`, `question`. Setiap service punya fungsi "ambil satu" (untuk endpoint uji) dan "ambil semua" (untuk paket).

### Pembagian modul
| Modul | Tabel |
|---|---|
| auth | (memakai `users`) |
| user | `users` |
| profile | `user_profiles` |
| subscription | `subscriptions`, `plans` |
| payment | `payments` |
| kana | `kana_groups`, `kana` |
| kanji | `kanji`, `kanji_parts`, `kanji_examples` |
| word | `words`, `word_forms` |
| story | `stories`, `scenes`, `story_lines`, `line_tokens` |
| question | `question_sets`, `questions`, `exam_sections` |
| meeting | `meetings`, `meeting_kanji`, `phases` |
| content | `content_releases` + perangkai paket |
| sync | `user_meeting_progress`, `cards`, `review_logs`, `daily_activities`, `test_attempts`, `attempt_answers` |

Aturan: tabel yang selalu dibuat & dibaca bersama → satu modul; tabel yang dipakai banyak fitur → modul sendiri.

### Alur `GET /v1/meetings/:id`
1. Ambil baris `meetings` (404 kalau tidak ada).
2. `learn_type = 'kana'` → `kana.service` dengan `kana_group_key`.
   `learn_type = 'kanji'` → ambil `meeting_kanji` (ORDER BY order_no) di meeting service → `kanji.service.getByChars(chars)` (3 query dengan `ANY`, berapa pun jumlah kanjinya).
3. `story_id` → `story.service`; `exercise_set_id` / `test_set_id` → `question.service`. Kolom ini bisa NULL: jangan dipanggil kalau NULL.

---

## 9. Status pengerjaan

- ✅ Setup: Fastify, autoload, env, plugins, Docker, ley, tsconfig, `.gitignore`.
- ✅ `auth` (register, login), `GET /v1/me`, `profile` (GET, PATCH), `subscription` (status premium).
- 🔄 Service baca konten: `kana` (selesai), `question` (sedang), lalu `kanji` → `story` → `meeting` → `content`.
- ⏭️ Berikutnya: `POST /v1/sync`.
- ⏳ Belakangan: ujian/simulasi & `exam_sections`, pembayaran (Midtrans/Xendit sandbox) + webhook, endpoint admin (impor & terbit konten), analitik hipotesis H2/H3, `onboarded_at`, rate limit login.

Belum diputuskan: payment gateway, cara menghitung rencana belajar premium, dashboard admin (kemungkinan template spreadsheet + importer dulu).

Referensi: `docs/api-design.md` (rancangan semua endpoint), `database.md` (penjelasan setiap tabel).

---

## 10. Catatan lain

- **Gambar Irasutoya** disimpan di dalam aplikasi; DB hanya menyimpan nama file (`stories.image`). Jangan mengambil gambar dari irasutoya.com saat runtime. Aturan Irasutoya: maksimal 20 gambar per karya tanpa izin. Repo `tattn/irasutoya` adalah scraper tidak resmi dan paket npm-nya rusak; boleh dijadikan referensi untuk script development saja.
- **Windows (lingkungan pemilik repo)**:
  - Folder proyek tidak boleh mengandung `&` atau `^` (bug npm `.cmd`).
  - PowerShell tidak mendukung `<`. Untuk menjalankan file SQL: `docker cp file.sql <container>:/tmp/x.sql` lalu `docker exec <container> psql -U <user> -d <db> -v ON_ERROR_STOP=1 -f /tmp/x.sql`.
  - Postman/HTTP client: pakai `127.0.0.1`, bukan `localhost` (bisa nyasar ke server lain di `::1`).
  - DBeaver: kalau muncul "current transaction is aborted", jalankan `ROLLBACK;` atau reconnect.
