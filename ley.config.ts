// Konfigurasi koneksi untuk ley. Nilainya diambil dari .env,
// sama dengan yang dipakai Fastify dan Docker.
export default {
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
};
