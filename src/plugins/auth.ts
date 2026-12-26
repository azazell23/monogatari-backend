import fp from "fastify-plugin";
import type { FastifyRequest } from "fastify";

export default fp(
  async (app) => {
    // Cek token login. Kalau valid, req.user.sub berisi id user.
    app.decorate("authenticate", async (req: FastifyRequest) => {
      try {
        await req.jwtVerify();
      } catch {
        throw app.httpErrors.unauthorized("Silakan login dulu");
      }

      const { rows } = await app.pg.query(
        "SELECT 1 FROM users WHERE id = $1",
        [req.user.sub],
      );
      if (rows.length === 0) {
        throw app.httpErrors.unauthorized("Akun tidak ditemukan");
      }
    });

    // Cek langganan premium aktif di database.
    app.decorate("requirePremium", async (req: FastifyRequest) => {
      const { rows } = await app.pg.query(
        `SELECT 1 FROM subscriptions
       WHERE user_id = $1 AND status = 'active' AND end_at > now()
       LIMIT 1`,
        [req.user.sub],
      );
      if (rows.length === 0)
        throw app.httpErrors.paymentRequired("Fitur ini khusus premium");
    });

    // Cek apakah user adalah admin
    app.decorate("requireAdmin", async (req: FastifyRequest) => {
      const { rows } = await app.pg.query<{ role: string }>(
        "SELECT role FROM users WHERE id = $1",
        [req.user.sub],
      );

      if (rows[0]?.role !== "admin") {
        throw app.httpErrors.unauthorized("Akses khusus admin");
      }
    });
  },
  { name: "auth", dependencies: ["sensible", "jwt", "db"] },
);

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest) => Promise<void>;
    requirePremium: (req: FastifyRequest) => Promise<void>;
    requireAdmin: (req: FastifyRequest) => Promise<void>;
  }
}
