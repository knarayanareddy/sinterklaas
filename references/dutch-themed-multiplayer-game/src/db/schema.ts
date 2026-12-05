import { jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import type { RoomState } from "../game/types";

// One row per live party room. The whole (server-authoritative) game state
// lives in a single jsonb document that is mutated under a row lock.
export const rooms = pgTable("rooms", {
  code: varchar("code", { length: 8 }).primaryKey(),
  state: jsonb("state").$type<RoomState>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
