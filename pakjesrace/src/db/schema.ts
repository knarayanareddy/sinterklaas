import {
  bigint,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/** Cloud saves: one JSON blob per anonymous player key (stored in the browser). */
export const saves = pgTable("saves", {
  playerKey: varchar("player_key", { length: 64 }).primaryKey(),
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Leaderboards for story runs and arena matches. */
export const scores = pgTable("scores", {
  id: serial("id").primaryKey(),
  playerKey: varchar("player_key", { length: 64 }).notNull(),
  name: varchar("name", { length: 24 }).notNull(),
  mode: varchar("mode", { length: 16 }).notNull(),
  score: integer("score").notNull(),
  meta: text("meta"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Multiplayer rooms (Pakjesjacht arena). Clients sync by polling /api/rooms/sync. */
export const rooms = pgTable("rooms", {
  code: varchar("code", { length: 8 }).primaryKey(),
  hostId: varchar("host_id", { length: 64 }).notNull(),
  status: varchar("status", { length: 12 }).notNull().default("lobby"),
  seed: integer("seed").notNull(),
  startedAt: bigint("started_at", { mode: "number" }),
  durationMs: integer("duration_ms").notNull().default(150000),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

export const roomPlayers = pgTable(
  "room_players",
  {
    roomCode: varchar("room_code", { length: 8 }).notNull(),
    id: varchar("id", { length: 64 }).notNull(),
    name: varchar("name", { length: 24 }).notNull(),
    cls: varchar("cls", { length: 16 }).notNull(),
    state: text("state").notNull().default("{}"),
    score: integer("score").notNull().default(0),
    joinedAt: bigint("joined_at", { mode: "number" }).notNull(),
    lastSeen: bigint("last_seen", { mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.roomCode, t.id] })],
);

export const roomEvents = pgTable(
  "room_events",
  {
    id: serial("id").primaryKey(),
    roomCode: varchar("room_code", { length: 8 }).notNull(),
    kind: varchar("kind", { length: 16 }).notNull(),
    fromId: varchar("from_id", { length: 64 }).notNull(),
    toId: varchar("to_id", { length: 64 }),
    data: text("data").notNull().default("{}"),
    /** Unique per room when set: used so only the first claim of a gift wins. */
    key: varchar("key", { length: 48 }),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (t) => [uniqueIndex("room_events_room_key").on(t.roomCode, t.key)],
);

/** Shared-TV Pakjesrace: one row per finished match (written best-effort by the in-memory room server). */
export const raceMatches = pgTable("race_matches", {
  id: serial("id").primaryKey(),
  roomCode: varchar("room_code", { length: 8 }).notNull(),
  endedReason: varchar("ended_reason", { length: 24 }).notNull(),
  durationMs: integer("duration_ms").notNull(),
  language: varchar("language", { length: 8 }).notNull(),
  /** JSON array with one entry per player: name, class, score breakdown, finish time. */
  results: text("results").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
