import { PrismaClient } from '@prisma/client'
import { PrismaNeon } from '@prisma/adapter-neon'
import { neonConfig } from '@neondatabase/serverless'
import ws from 'ws'

/* Neon WebSocket setup (Node.js only) */
neonConfig.webSocketConstructor = ws

/* Create Prisma Neon adapter */
const connectionString = process.env.DATABASE_URL;
const localDatabase = connectionString && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(connectionString).hostname);
const options = localDatabase ? {} : {adapter: new PrismaNeon({connectionString})};

/* Prisma singleton (JS-safe) */
const globalForPrisma = globalThis

const prisma =
  globalForPrisma.prisma ||
  new PrismaClient(options)

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export default prisma
export { prisma }
