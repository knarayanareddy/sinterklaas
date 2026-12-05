import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  phase: text("phase").notNull().default("lobby"), // lobby | play | reveal | vote | result | power | zap | final
  round: integer("round").notNull().default(0),
  step: integer("step").notNull().default(0), // question index inside quiz rounds
  totalRounds: integer("total_rounds").notNull().default(8),
  spicy: boolean("spicy").notNull().default(false),
  plan: jsonb("plan").$type<string[]>().notNull().default([]),
  content: jsonb("content").$type<Record<string, unknown>>().notNull().default({}),
  roundDelta: jsonb("round_delta").$type<Record<string, number>>().notNull().default({}),
  result: jsonb("result").$type<Record<string, unknown>>().notNull().default({}),
  log: jsonb("log").$type<LogEvent[]>().notNull().default([]),
  usedContent: jsonb("used_content").$type<Record<string, number[]>>().notNull().default({}),
  phaseEndsAt: timestamp("phase_ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  token: text("token").notNull().unique(),
  name: text("name").notNull(),
  avatar: text("avatar").notNull(),
  isHost: boolean("is_host").notNull().default(false),
  score: integer("score").notNull().default(0),
  effects: jsonb("effects").$type<string[]>().notNull().default([]),
  stats: jsonb("stats").$type<PlayerStats>().notNull().default({ wins: 0, hits: 0, punished: 0 }),
  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const entries = pgTable(
  "entries",
  {
    id: serial("id").primaryKey(),
    roomId: integer("room_id").notNull(),
    round: integer("round").notNull(),
    playerId: integer("player_id").notNull(),
    kind: text("kind").notNull(), // tap | a0..a2 (quiz) | write | vote
    value: text("value").notNull().default(""),
    num: integer("num").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("entries_unique").on(t.roomId, t.round, t.playerId, t.kind)],
);

export const hallOfFame = pgTable("hall_of_fame", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  avatar: text("avatar").notNull(),
  score: integer("score").notNull(),
  playerCount: integer("player_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PlayerStats = { wins: number; hits: number; punished: number };

export type LogEvent = {
  t: number;
  emoji: string;
  nl: string;
  en: string;
};
