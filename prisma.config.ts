import "dotenv/config";
import { defineConfig, env } from "prisma/config";

/**
 * Prisma 7 Database Configuration File.
 * Specifies the schema path and dynamic environment-based datasource URL.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
  migrations: {
    // This tells Prisma to use Bun to execute your seed file
    seed: 'bun run ./prisma/seed.ts',
  },
});
