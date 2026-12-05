import {
  pgTable,
  text,
  integer,
  boolean,
  jsonb,
  bigint,
  serial,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { RoomMeta, RoundData, CardId, Boost } from "@/lib/shared";

export const rooms = pgTable("rooms", {
  code: text("code").primaryKey(),
  hostId: text("host_id").notNull(),
  phase: text("phase").notNull().default("lobby"),
  roundIndex: integer("round_index").notNull().default(-1),
  totalRounds: integer("total_rounds").notNull().default(6),
  spice: integer("spice").notNull().default(1),
  round: jsonb("round").$type<RoundData | null>(),
  meta: jsonb("meta")
    .$type<RoomMeta>()
    .notNull()
    .default({ usedQuestions: [], usedTargets: [], usedRhymes: [], usedPunishments: [] }),
  phaseEndsAt: bigint("phase_ends_at", { mode: "number" }),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

export const players = pgTable(
  "players",
  {
    id: text("id").primaryKey(),
    roomCode: text("room_code").notNull(),
    name: text("name").notNull(),
    avatar: text("avatar").notNull(),
    score: integer("score").notNull().default(0),
    nickname: text("nickname"),
    nicknameEn: text("nickname_en"),
    shield: boolean("shield").notNull().default(false),
    boost: text("boost").$type<Boost>().notNull().default("none"),
    hand: jsonb("hand").$type<CardId[]>().notNull().default([]),
    punishment: text("punishment"),
    punishCount: integer("punish_count").notNull().default(0),
    stealCount: integer("steal_count").notNull().default(0),
    lastSeen: bigint("last_seen", { mode: "number" }).notNull(),
    joinedAt: bigint("joined_at", { mode: "number" }).notNull(),
  },
  (t) => [index("players_room_idx").on(t.roomCode)],
);

export const submissions = pgTable(
  "submissions",
  {
    id: serial("id").primaryKey(),
    roomCode: text("room_code").notNull(),
    roundIndex: integer("round_index").notNull(),
    playerId: text("player_id").notNull(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    at: bigint("at", { mode: "number" }).notNull(),
  },
  (t) => [
    uniqueIndex("submissions_uniq").on(t.roomCode, t.roundIndex, t.playerId, t.kind),
  ],
);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    roomCode: text("room_code").notNull(),
    kind: text("kind").notNull(),
    text: text("text").notNull(),
    at: bigint("at", { mode: "number" }).notNull(),
  },
  (t) => [index("events_room_idx").on(t.roomCode)],
);
