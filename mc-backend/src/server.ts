import { createApp } from "./app";
import { env } from "./lib/env";
import { logger } from "./lib/logger";
import { prisma } from "./lib/prisma";
import { ensureInitialSeed } from "./lib/seed";

const app = createApp();

async function bootstrap() {
  if (env.AUTO_SEED_ON_EMPTY) {
    try {
      const seeded = await ensureInitialSeed(prisma);
      if (seeded) {
        logger.info("Initialized empty database with seed data");
      }
    } catch (err) {
      logger.error({ err }, "Initial auto-seed check failed");
    }
  }

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "mc-backend server listening");
  });

  async function shutdown(signal: string) {
    logger.info({ signal }, "Shutting down gracefully");
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void bootstrap();
