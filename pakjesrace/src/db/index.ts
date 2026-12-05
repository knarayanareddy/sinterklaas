import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// The race and local solo game do not require Postgres. Delay initializing the
// database until an optional persistence endpoint actually uses it, so builds
// and the race can run without DATABASE_URL.
const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};
let instance: ReturnType<typeof drizzle> | undefined;
function getDb() {
  if (instance) return instance;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for online persistence");
  const pool = globalForDb.__arenaNextJsPostgresqlPool ?? new Pool({ connectionString: url });
  if (process.env.NODE_ENV !== "production") globalForDb.__arenaNextJsPostgresqlPool = pool;
  instance = drizzle(pool);
  return instance;
}
export const db: ReturnType<typeof drizzle> = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, property) {
    const database = getDb();
    const value = Reflect.get(database, property, database);
    return typeof value === "function" ? value.bind(database) : value;
  },
});
