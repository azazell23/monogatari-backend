import type { FastifyInstance } from "fastify";
import type { User } from "../user/user.schema.js";

import type {
  PremiumStatus,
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

function toSubscription(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    planCode: row.plan_code,
    status: row.status,
    startAt: row.start_at.toISOString(),
    endAt: row.end_at.toISOString(),
  };
}

function toPremiumStatus(row: SubscriptionRow | undefined): PremiumStatus {
  if (!row) return { active: false, planCode: null, endAt: null };
  return {
    active: true,
    planCode: row.plan_code,
    endAt: row.end_at.toISOString(),
  };
}

export function createSubscriptionService(app: FastifyInstance) {
  return {
    async getSubscription(user: User): Promise<Subscription> {
      const { rows } = await app.pg.query<SubscriptionRow>(
        `
            SELECT
                *
            FROM
                subscriptions
            where
                user_id = $1
        `,
        [user.id],
      );
      const row = rows[0];
      if (!row || row === undefined) {
        throw app.httpErrors.notFound("User tidak berlangganan");
      }
      const subscription = toSubscription(row);
      return subscription;
    },
    async getSubscriptionStatus(user: User): Promise<PremiumStatus> {
      const { rows } = await app.pg.query<SubscriptionRow>(
        `
            SELECT
                *
            FROM
                subscriptions
            where
                user_id = $1
        `,
        [user.id],
      );
      const row = rows[0];
      const status = toPremiumStatus(row);
      return status;
    },
  };
}

export type SubscriptionService = ReturnType<typeof createSubscriptionService>;
