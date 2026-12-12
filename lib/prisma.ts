import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import { runtimeDatabaseUrl } from './database-url';

const connectionString = runtimeDatabaseUrl(process.env.DATABASE_URL!);

// Local Postgres speaks plain TCP; hosted Postgres (Supabase) requires TLS.
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);

function createClient() {
  const adapter = new PrismaPg({
    connectionString,
    // The Supabase session pooler has a small shared client limit. Keep each
    // serverless instance to one connection so concurrent instances fit better.
    max: 1,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
  });
  return new PrismaClient({ adapter });
}

// In development the server reloads this file whenever code changes. Without
// this cache every reload would open a brand-new pool and leave the old one
// holding its connections until the pooler's limit is used up.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient>; prismaClientKey?: string };
const clientKey = `${connectionString}:pool-v2`;
if (globalForPrisma.prisma && globalForPrisma.prismaClientKey !== clientKey) {
  void globalForPrisma.prisma.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = prisma;
globalForPrisma.prismaClientKey = clientKey;
