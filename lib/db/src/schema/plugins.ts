import { pgTable, text, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

export const pluginsTable = pgTable("plugins", {
  id: text("id").primaryKey(),
  repoFull: text("repo_full").notNull().unique(), // "owner/repo"
  name: text("name").notNull(),
  description: text("description"),
  stars: integer("stars").default(0),
  hookType: text("hook_type"), // onTick | onSignal | beforeOrder | afterOrder
  installed: boolean("installed").default(false),
  enabled: boolean("enabled").default(false),
  config: jsonb("config").default({}),
  readme: text("readme"),
  installedAt: timestamp("installed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});
