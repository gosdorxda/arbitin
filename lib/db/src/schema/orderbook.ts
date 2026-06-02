import { pgTable, serial, integer, numeric, timestamp, varchar, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { marketsTable } from "./markets";
import { exchangesTable } from "./exchanges";

export const orderbookEntriesTable = pgTable(
  "orderbook_entries",
  {
    id: serial("id").primaryKey(),
    marketId: integer("market_id")
      .notNull()
      .references(() => marketsTable.id, { onDelete: "cascade" }),
    exchangeId: integer("exchange_id")
      .notNull()
      .references(() => exchangesTable.id, { onDelete: "cascade" }),
    side: varchar("side", { length: 4 }).notNull(),
    price: numeric("price", { precision: 30, scale: 10 }).notNull(),
    quantity: numeric("quantity", { precision: 30, scale: 10 }).notNull(),
    level: integer("level").notNull(),
    fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.marketId, t.side, t.level)],
);

export const orderbookRelations = relations(orderbookEntriesTable, ({ one }) => ({
  market: one(marketsTable, {
    fields: [orderbookEntriesTable.marketId],
    references: [marketsTable.id],
  }),
  exchange: one(exchangesTable, {
    fields: [orderbookEntriesTable.exchangeId],
    references: [exchangesTable.id],
  }),
}));

export const selectOrderbookEntrySchema = createSelectSchema(orderbookEntriesTable);
export type OrderbookEntry = typeof orderbookEntriesTable.$inferSelect;
