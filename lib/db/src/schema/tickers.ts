import { pgTable, serial, integer, numeric, timestamp, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { marketsTable } from "./markets";
import { exchangesTable } from "./exchanges";

export const tickersTable = pgTable(
  "tickers",
  {
    id: serial("id").primaryKey(),
    marketId: integer("market_id")
      .notNull()
      .references(() => marketsTable.id, { onDelete: "cascade" }),
    exchangeId: integer("exchange_id")
      .notNull()
      .references(() => exchangesTable.id, { onDelete: "cascade" }),
    lastPrice: numeric("last_price", { precision: 30, scale: 10 }).notNull(),
    bidPrice: numeric("bid_price", { precision: 30, scale: 10 }),
    askPrice: numeric("ask_price", { precision: 30, scale: 10 }),
    volume24h: numeric("volume_24h", { precision: 30, scale: 10 }),
    change24h: numeric("change_24h", { precision: 10, scale: 4 }),
    fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.marketId)],
);

export const tickersRelations = relations(tickersTable, ({ one }) => ({
  market: one(marketsTable, {
    fields: [tickersTable.marketId],
    references: [marketsTable.id],
  }),
  exchange: one(exchangesTable, {
    fields: [tickersTable.exchangeId],
    references: [exchangesTable.id],
  }),
}));

export const selectTickerSchema = createSelectSchema(tickersTable);
export type Ticker = typeof tickersTable.$inferSelect;
