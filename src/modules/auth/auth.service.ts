import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import type { User } from "../user/user.schema.js";
import type { LoginBody, MeResponse, RegisterBody } from "./auth.schema.js";
import type { SubscriptionService } from "../subscription/subscription.service.js";
import type { UserService } from "../user/user.service.js";
import { getMeetingStreak } from "../../utils/streak.js";

const BCRYPT_COST = 10;

// Hash palsu untuk dibandingkan saat email tidak ditemukan,
// supaya lama prosesnya sama dan email terdaftar tidak bisa ditebak dari waktu respons.
const DUMMY_HASH = bcrypt.hashSync("dummy-password", BCRYPT_COST);

type UserRow = {
  id: string;
  role: "user" | "admin";
  name: string;
  email: string;
  created_at: Date;
};

function toUser(row: UserRow): User {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    createdAt: row.created_at.toISOString(),
  };
}

export function createAuthService(
  app: FastifyInstance,
  subscription: SubscriptionService,
  users: UserService,
) {
  return {
    async register(input: RegisterBody): Promise<User> {
      const email = input.email.trim().toLowerCase();
      const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

      try {
        // users dan user_profiles dibuat bersamaan: kalau salah satu gagal, dua-duanya batal
        return await app.pg.transact(async (client) => {
          const { rows } = await client.query<UserRow>(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, role, name, email, created_at`,
            [input.name.trim(), email, passwordHash],
          );
          const row = rows[0];
          if (!row) throw new Error("INSERT users tidak mengembalikan data");

          return toUser(row);
        });
      } catch (err) {
        // 23505 = unique_violation (email sudah dipakai)
        if ((err as { code?: string }).code === "23505") {
          throw app.httpErrors.conflict("Email sudah terdaftar");
        }
        throw err;
      }
    },

    async login(input: LoginBody): Promise<User> {
      const email = input.email.trim().toLowerCase();
      const { rows } = await app.pg.query<UserRow & { password_hash: string }>(
        "SELECT id, name, role, email, created_at, password_hash FROM users WHERE email = $1",
        [email],
      );
      const row = rows[0];

      const ok = await bcrypt.compare(
        input.password,
        row?.password_hash ?? DUMMY_HASH,
      );
      if (!row || !ok) {
        // Pesan sama untuk email salah dan password salah
        throw app.httpErrors.unauthorized("Email atau password salah");
      }

      await app.pg.query(
        "UPDATE users SET last_login_at = now() WHERE id = $1",
        [row.id],
      );
      return toUser(row);
    },

    async me(userId: string): Promise<MeResponse> {
      const { rows } = await app.pg.query<UserRow>(
        `
        SELECT 
          id, 
          name, 
          role, 
          email, 
          created_at
        FROM 
          users u
        WHERE 
          id = $1`,
        [userId],
      );
      const row = rows[0];
      if (!row) {
        throw app.httpErrors.notFound("User kemungkinan dihapus");
      }
      const user = toUser(row);
      const [profile, subscription_, streak] = await Promise.all([
        users.getProfile(userId),
        subscription.getSubscription(userId),
        getMeetingStreak(app.pg, userId),
      ]);
      return { ...user, profile, subscription: subscription_, streak };
    },

    createToken(user: User): string {
      return app.jwt.sign({ sub: user.id });
    },
  };
}
export type AuthService = ReturnType<typeof createAuthService>;
