import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// the unpooled url: migrations want a direct connection, not the pooler
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  // a deploy must never ship code ahead of its tables; a local build without a database may
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set, so the database cannot be migrated");
  console.log("migrate: no DATABASE_URL, skipped");
} else {
  await migrate(drizzle({ client: neon(url) }), { migrationsFolder: "drizzle" });
  console.log("migrate: database is up to date");
}
