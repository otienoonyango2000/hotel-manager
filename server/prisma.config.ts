import "dotenv/config";
import { defineConfig, env } from "prisma/config";

/*
 * This file configures the Prisma command-line tools.
 *
 * It specifies:
 * 1. Where the Prisma schema is stored.
 * 2. Where database migration files will be created.
 * 3. Which environment variable contains the database connection.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: env("DATABASE_URL"),
  },
});