import type { FastifyInstance } from "fastify";
import { ACTIVE_SUBSCRIPTION } from "../../utils/premium.js";

import type {
  Plan,
  Subscription,
  SubscriptionStatus,
} from "./subscription.schema.js";

type SubscriptionRow = {
  id: string; // bigserial → dikembalikan pg sebagai string
  user_id: string;
  plan_code: string;
  status: SubscriptionStatus;
  start_at: Date;
  end_at: Date;
};

type PlanRow = {
  code: string;
  name: string;
  price: number;
  duration_days: number;
  is_active: boolean;
};

function toPlan(row: PlanRow): Plan {
  return {
    code: row.code,
    name: row.name,
    price: row.price,
    durationDays: row.duration_days,
    isActive: row.is_active,
  };
}

function toSubscription(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    planCode: row.plan_code,
    status: row.status,
    startAt: row.start_at.toISOString(),
    endAt: row.end_at.toISOString(),
  };
}

export function createSubscriptionService(app: FastifyInstance) {
  return {
    async getPlans(): Promise<Plan[]> {
      const { rows } = await app.pg.query<PlanRow>(
        `SELECT code, name, price, duration_days, is_active
         FROM plans
         WHERE is_active = true
         ORDER BY price, code`,
      );
      return rows.map(toPlan);
    },

    async claimTrial(userId: string): Promise<Subscription> {
      return app.pg.transact(async (client) => {
        const { rows: plans } = await client.query<{ code: string }>(
          `SELECT
            code
           FROM plans
           WHERE code = $1 AND is_active = true`,
          ["trial"],
        );
        const trialPlan = plans[0];
        if (!trialPlan) {
          throw app.httpErrors.notFound("Paket trial tidak tersedia");
        }

        const { rows } = await client.query<{ id: string }>(
          `UPDATE users
           SET trial_taken = true
           WHERE id = $1 AND trial_taken = false
           RETURNING id`,
          [userId],
        );
        const claim = rows[0];
        if (claim) {
          const { rows: subscriptions } = await client.query<SubscriptionRow>(
            `INSERT INTO subscriptions (user_id, plan_code, status, start_at, end_at)
             VALUES ($1, $2, 'active', NOW(), NOW() + INTERVAL '7 days')
              RETURNING *`,
            [userId, trialPlan.code],
          );
          const subscription = subscriptions[0];
          if (!subscription) {
            throw app.httpErrors.internalServerError(
              "Terjadi kesalahan saat claim langganan trial",
            );
          }
          return toSubscription(subscription);
        }

        const { rows: users } = await client.query<{ id: string }>(
          "SELECT id FROM users WHERE id = $1",
          [userId],
        );
        if (users.length === 0) {
          throw app.httpErrors.unauthorized("Akun tidak ditemukan");
        }
        throw app.httpErrors.conflict("Trial sudah pernah diklaim");
      });
    },

    /** Langganan yang sedang aktif (aturan Premium sama dengan utils/premium.ts), atau null. */
    async getSubscription(userId: string): Promise<Subscription> {
      const { rows } = await app.pg.query<SubscriptionRow>(
        `SELECT s.* FROM subscriptions s
         WHERE s.user_id = $1 AND ${ACTIVE_SUBSCRIPTION}
         ORDER BY s.end_at DESC
         LIMIT 1`,
        [userId],
      );
      const row = rows[0];
      if (!row) {
        return null as unknown as Subscription;
      }
      const subscription = toSubscription(row);
      return subscription;
    },
  };
}

export type SubscriptionService = ReturnType<typeof createSubscriptionService>;
