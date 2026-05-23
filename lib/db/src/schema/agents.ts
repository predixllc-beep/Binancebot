import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const agentsTable = pgTable("agents", {
  id:          text("id").primaryKey(),
  name:        text("name").notNull(),
  provider:    text("provider").notNull(),
  model:       text("model").notNull(),
  role:        text("role").notNull(),
  isActive:    boolean("is_active").notNull().default(true),
  // Stored as serialized JSON arrays
  exchangeIds: text("exchange_ids").notNull().default("[]"),
  agentType:   text("agent_type").notNull().default("llm"),
  marketTypes: text("market_types").notNull().default("[]"),
  createdAt:   timestamp("created_at").notNull().defaultNow(),
  updatedAt:   timestamp("updated_at").notNull().defaultNow(),
});

export const insertAgentSchema = createInsertSchema(agentsTable).omit({ createdAt: true, updatedAt: true });
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type AgentEntity = typeof agentsTable.$inferSelect;
