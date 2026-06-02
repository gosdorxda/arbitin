import { db } from "@workspace/db";
import {
  exchangesTable,
  marketsTable,
  tickersTable,
  orderbookEntriesTable,
} from "@workspace/db";
import { eq, and, notInArray } from "drizzle-orm";
import { getAdapter } from "./registry";
import { logger } from "../logger";

export interface SyncResult {
  exchangeId: number;
  exchangeName: string;
  marketsUpdated: number;
  success: boolean;
  error?: string;
}

export async function syncExchange(exchangeId: number): Promise<SyncResult> {
  const [exchange] = await db
    .select()
    .from(exchangesTable)
    .where(eq(exchangesTable.id, exchangeId))
    .limit(1);

  if (!exchange) {
    return { exchangeId, exchangeName: "unknown", marketsUpdated: 0, success: false, error: "Exchange not found" };
  }

  if (!exchange.isActive) {
    return { exchangeId, exchangeName: exchange.name, marketsUpdated: 0, success: false, error: "Exchange is inactive" };
  }

  const adapter = getAdapter(exchange.slug);
  if (!adapter) {
    return { exchangeId, exchangeName: exchange.name, marketsUpdated: 0, success: false, error: `No adapter for slug: ${exchange.slug}` };
  }

  try {
    const tickers = await adapter.fetchTickers();
    let marketsUpdated = 0;

    const activeSymbols: string[] = [];

    for (const ticker of tickers) {
      const [market] = await db
        .insert(marketsTable)
        .values({
          exchangeId: exchange.id,
          symbol: ticker.symbol,
          baseAsset: ticker.baseAsset,
          quoteAsset: ticker.quoteAsset,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: [marketsTable.exchangeId, marketsTable.symbol],
          set: { isActive: true },
        })
        .returning();

      if (!market) continue;
      activeSymbols.push(ticker.symbol);

      await db
        .insert(tickersTable)
        .values({
          marketId: market.id,
          exchangeId: exchange.id,
          lastPrice: ticker.lastPrice,
          bidPrice: ticker.bidPrice || null,
          askPrice: ticker.askPrice || null,
          volume24h: ticker.volume24h || null,
          change24h: ticker.change24h || null,
          fetchedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [tickersTable.marketId],
          set: {
            lastPrice: ticker.lastPrice,
            bidPrice: ticker.bidPrice || null,
            askPrice: ticker.askPrice || null,
            volume24h: ticker.volume24h || null,
            change24h: ticker.change24h || null,
            fetchedAt: new Date(),
          },
        });

      marketsUpdated++;
    }

    if (activeSymbols.length > 0) {
      const stale = await db
        .delete(marketsTable)
        .where(
          and(
            eq(marketsTable.exchangeId, exchange.id),
            notInArray(marketsTable.symbol, activeSymbols),
          )
        )
        .returning({ symbol: marketsTable.symbol });
      if (stale.length > 0) {
        logger.info({ exchange: exchange.slug, removed: stale.length }, "Removed stale markets");
      }
    }

    logger.info({ exchange: exchange.slug, marketsUpdated }, "Exchange sync complete");
    return { exchangeId: exchange.id, exchangeName: exchange.name, marketsUpdated, success: true };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, exchange: exchange.slug }, "Exchange sync failed");
    return { exchangeId: exchange.id, exchangeName: exchange.name, marketsUpdated: 0, success: false, error };
  }
}

export async function syncAllExchanges(): Promise<SyncResult[]> {
  const exchanges = await db
    .select()
    .from(exchangesTable)
    .where(eq(exchangesTable.isActive, true));

  const results = await Promise.allSettled(
    exchanges.map((ex) => syncExchange(ex.id)),
  );

  return results.map((r) =>
    r.status === "fulfilled"
      ? r.value
      : { exchangeId: 0, exchangeName: "unknown", marketsUpdated: 0, success: false, error: String(r.reason) },
  );
}

export async function fetchAndStoreOrderbook(marketId: number): Promise<boolean> {
  const [market] = await db
    .select({
      id: marketsTable.id,
      symbol: marketsTable.symbol,
      exchangeId: marketsTable.exchangeId,
      exchangeSlug: exchangesTable.slug,
    })
    .from(marketsTable)
    .innerJoin(exchangesTable, eq(marketsTable.exchangeId, exchangesTable.id))
    .where(eq(marketsTable.id, marketId))
    .limit(1);

  if (!market) return false;

  const adapter = getAdapter(market.exchangeSlug);
  if (!adapter) return false;

  const orderbook = await adapter.fetchOrderbook(market.symbol);
  if (!orderbook) return false;

  await db
    .delete(orderbookEntriesTable)
    .where(eq(orderbookEntriesTable.marketId, marketId));

  const entries = [
    ...orderbook.bids.map((b, i) => ({
      marketId,
      exchangeId: market.exchangeId,
      side: "bid" as const,
      price: b.price,
      quantity: b.quantity,
      level: i + 1,
      fetchedAt: new Date(),
    })),
    ...orderbook.asks.map((a, i) => ({
      marketId,
      exchangeId: market.exchangeId,
      side: "ask" as const,
      price: a.price,
      quantity: a.quantity,
      level: i + 1,
      fetchedAt: new Date(),
    })),
  ];

  if (entries.length > 0) {
    await db.insert(orderbookEntriesTable).values(entries);
  }

  return true;
}
