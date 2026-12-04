import { pgTable, uuid, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const interviews = pgTable("interviews", {
  id: uuid().primaryKey().defaultRandom(),
  role: text().notNull(),
  skills: jsonb().$type<string[]>().notNull(),
  difficulty: text().notNull().default("Medium"),
  questionCount: integer("question_count").notNull(),
  questions: jsonb().$type<any[]>().notNull().default([]),
  answers: jsonb().$type<any[]>().notNull().default([]),
  status: text().notNull().default("created"),
  report: jsonb().$type<any>(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
