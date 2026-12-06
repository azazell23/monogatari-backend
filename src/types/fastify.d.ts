import "fastify";
import "@fastify/jwt";

declare module "fastify" {
  interface FastifyInstance {
    config: {
      NODE_ENV: string;
      HOST: string;
      PORT: number;
      DB_HOST: string;
      DB_PORT: number;
      DB_USER: string;
      DB_PASSWORD: string;
      DB_NAME: string;
      JWT_SECRET: string;
      JWT_EXPIRES_IN: string;
    };
  }
  interface FastifyContextConfig {
    public?: boolean;
  }
}

// Isi token login. "sub" = id user.
declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string };
  }
}
