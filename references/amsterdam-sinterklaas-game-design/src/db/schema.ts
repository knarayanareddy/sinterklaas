import { bigint, integer, jsonb, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

// One row per live party room. The whole game state is a JSON document that is
// only ever mutated inside a row-locked transaction (server-authoritative).
export const rooms = pgTable("rooms", {
  code: varchar("code", { length: 8 }).primaryKey(),
  state: jsonb("state").notNull(),
  version: integer("version").notNull().default(0),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Winners of finished games – the "Eregalerij" on the landing page.
export const hallOfFame = pgTable("hall_of_fame", {
  id: serial("id").primaryKey(),
  winner: text("winner").notNull(),
  avatar: text("avatar").notNull().default("🎅"),
  score: integer("score").notNull(),
  players: integer("players").notNull(),
  loser: text("loser"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
