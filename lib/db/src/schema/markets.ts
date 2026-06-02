import { pgTable, serial, integer, varchar, boolean, timestamp, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { exchangesTable } from "./exchanges";

export const marketsTable = pgTable(
  "markets",
  {
    id: serial("id").primaryKey(),
    exchangeId: integer("exchange_id")
      .notNull()
      .references(() => exchangesTable.id, { onDelete: "cascade" }),
    symbol: varchar("symbol", { length: 30 }).notNull(),
    baseAsset: varchar("base_asset", { length: 20 }).notNull(),
    quoteAsset: varchar("quote_asset", { length: 20 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.exchangeId, t.symbol)],
);

export const marketsRelations = relations(marketsTable, ({ one }) => ({
  exchange: one(exchangesTable, {
    fields: [marketsTable.exchangeId],
    references: [exchangesTable.id],
  }),
}));

export const exchangesRelations = relations(exchangesTable, ({ many }) => ({
  markets: many(marketsTable),
}));

export const insertMarketSchema = createInsertSchema(marketsTable).omit({
  id: true,
  createdAt: true,
});
export const selectMarketSchema = createSelectSchema(marketsTable);
export type InsertMarket = z.infer<typeof insertMarketSchema>;
export type Market = typeof marketsTable.$inferSelect;
