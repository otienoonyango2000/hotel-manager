import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/*
 * Read the PostgreSQL connection string from the .env file.
 *
 * The application cannot connect to PostgreSQL without this value.
 */
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is missing. Add it to the server/.env file.",
  );
}

/*
 * Prisma 7 uses a database driver adapter.
 *
 * PrismaPg connects Prisma Client to PostgreSQL through the
 * installed 'pg' Node.js database driver.
 */
const adapter = new PrismaPg({
  connectionString,
});

/*
 * Create one shared Prisma Client instance.
 *
 * Passing the adapter is required in Prisma 7.
 */
const prisma = new PrismaClient({
  adapter,
});

export default prisma;