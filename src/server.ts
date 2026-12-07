import { buildApp } from "./app.js";

const app = await buildApp();
try {
  await app.ready();
  console.log(app.printRoutes({ commonPrefix: false }));
  await app.listen({ host: app.config.HOST, port: app.config.PORT });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
