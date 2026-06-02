import { Router } from "express";
import { db } from "@workspace/db";
import {
  marketsTable,
  tickersTable,
  exchangesTable,
  orderbookEntriesTable,
} from "@workspace/db";
import { eq, and, asc, desc, isNotNull } from "drizzle-orm";
import { fetchAndStoreOrderbook } from "../lib/exchanges/fetcher";

const router = Router();

router.get("/markets", async (req, res) => {
  const { exchangeId, symbol, baseAsset } = req.query as Record<string, string | undefined>;

  const rows = await db
    .select({
      id: marketsTable.id,
      exchangeId: marketsTable.exchangeId,
      exchangeName: exchangesTable.name,
      exchangeSlug: exchangesTable.slug,
      pairUrlTemplate: exchangesTable.pairUrlTemplate,
      symbol: marketsTable.symbol,
      baseAsset: marketsTable.baseAsset,
      quoteAsset: marketsTable.quoteAsset,
      isActive: marketsTable.isActive,
      createdAt: marketsTable.createdAt,
      tickerId: tickersTable.id,
      lastPrice: tickersTable.lastPrice,
      bidPrice: tickersTable.bidPrice,
      askPrice: tickersTable.askPrice,
      volume24h: tickersTable.volume24h,
      change24h: tickersTable.change24h,
      fetchedAt: tickersTable.fetchedAt,
      tickerExchangeId: tickersTable.exchangeId,
      tickerMarketId: tickersTable.marketId,
    })
    .from(marketsTable)
    .innerJoin(exchangesTable, eq(marketsTable.exchangeId, exchangesTable.id))
    .leftJoin(tickersTable, eq(marketsTable.id, tickersTable.marketId))
    .where(
      and(
        exchangeId ? eq(marketsTable.exchangeId, parseInt(exchangeId, 10)) : undefined,
        symbol ? eq(marketsTable.symbol, symbol) : undefined,
        baseAsset ? eq(marketsTable.baseAsset, baseAsset.toUpperCase()) : undefined,
      ),
    )
    .orderBy(asc(marketsTable.symbol), asc(exchangesTable.name));

  const result = rows.map((r) => {
    const pairUrl = r.pairUrlTemplate
      ? r.pairUrlTemplate
          .replace("{BASE}", r.baseAsset.toUpperCase())
          .replace("{QUOTE}", r.quoteAsset.toUpperCase())
          .replace("{base}", r.baseAsset.toLowerCase())
          .replace("{quote}", r.quoteAsset.toLowerCase())
      : null;
    return {
      id: r.id,
      exchangeId: r.exchangeId,
      exchangeName: r.exchangeName,
      exchangeSlug: r.exchangeSlug,
      symbol: r.symbol,
      baseAsset: r.baseAsset,
      quoteAsset: r.quoteAsset,
      isActive: r.isActive,
      createdAt: r.createdAt,
      pairUrl,
      ticker: r.tickerId
        ? {
            id: r.tickerId,
            marketId: r.tickerMarketId,
            exchangeId: r.tickerExchangeId,
            lastPrice: r.lastPrice,
            bidPrice: r.bidPrice,
            askPrice: r.askPrice,
            volume24h: r.volume24h,
            change24h: r.change24h,
            fetchedAt: r.fetchedAt,
          }
        : null,
    };
  });

  res.json(result);
});

router.get("/markets/arbitrage", async (req, res) => {
  const { minSpreadPct, baseAsset } = req.query as Record<string, string | undefined>;
  const minSpread = parseFloat(minSpreadPct ?? "0.1");

  const rows = await db
    .select({
      marketId: marketsTable.id,
      symbol: marketsTable.symbol,
      baseAsset: marketsTable.baseAsset,
      quoteAsset: marketsTable.quoteAsset,
      exchangeName: exchangesTable.name,
      exchangeSlug: exchangesTable.slug,
      lastPrice: tickersTable.lastPrice,
      askPrice: tickersTable.askPrice,
      bidPrice: tickersTable.bidPrice,
    })
    .from(tickersTable)
    .innerJoin(marketsTable, eq(tickersTable.marketId, marketsTable.id))
    .innerJoin(exchangesTable, eq(marketsTable.exchangeId, exchangesTable.id))
    .where(
      and(
        isNotNull(tickersTable.lastPrice),
        baseAsset ? eq(marketsTable.baseAsset, baseAsset.toUpperCase()) : undefined,
        eq(exchangesTable.isActive, true),
      ),
    );

  const bySymbol = new Map<
    string,
    { symbol: string; baseAsset: string; quoteAsset: string; entries: typeof rows }
  >();

  for (const row of rows) {
    const key = `${row.baseAsset}/${row.quoteAsset}`;
    if (!bySymbol.has(key)) {
      bySymbol.set(key, { symbol: row.symbol, baseAsset: row.baseAsset, quoteAsset: row.quoteAsset, entries: [] });
    }
    bySymbol.get(key)!.entries.push(row);
  }

  const opportunities: Array<{
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    buyExchange: string;
    buyExchangeSlug: string;
    buyPrice: string;
    sellExchange: string;
    sellExchangeSlug: string;
    sellPrice: string;
    spreadPct: number;
    spreadAbs: string;
    potentialProfit: string;
  }> = [];

  for (const { symbol, baseAsset, quoteAsset, entries } of bySymbol.values()) {
    if (entries.length < 2) continue;

    let lowestAsk = Infinity;
    let lowestAskEntry: (typeof entries)[0] | null = null;
    let highestBid = -Infinity;
    let highestBidEntry: (typeof entries)[0] | null = null;

    for (const e of entries) {
      const ask = parseFloat(e.askPrice ?? e.lastPrice ?? "0");
      const bid = parseFloat(e.bidPrice ?? e.lastPrice ?? "0");
      if (ask > 0 && ask < lowestAsk) {
        lowestAsk = ask;
        lowestAskEntry = e;
      }
      if (bid > 0 && bid > highestBid) {
        highestBid = bid;
        highestBidEntry = e;
      }
    }

    if (!lowestAskEntry || !highestBidEntry) continue;
    if (lowestAskEntry.exchangeSlug === highestBidEntry.exchangeSlug) continue;
    if (highestBid <= lowestAsk) continue;

    const spreadAbs = highestBid - lowestAsk;
    const spreadPct = (spreadAbs / lowestAsk) * 100;

    if (spreadPct < minSpread) continue;

    const potentialProfit = ((spreadAbs / lowestAsk) * 1000).toFixed(4);

    opportunities.push({
      symbol,
      baseAsset,
      quoteAsset,
      buyExchange: lowestAskEntry.exchangeName,
      buyExchangeSlug: lowestAskEntry.exchangeSlug,
      buyPrice: lowestAsk.toString(),
      sellExchange: highestBidEntry.exchangeName,
      sellExchangeSlug: highestBidEntry.exchangeSlug,
      sellPrice: highestBid.toString(),
      spreadPct: parseFloat(spreadPct.toFixed(4)),
      spreadAbs: spreadAbs.toFixed(10),
      potentialProfit,
    });
  }

  opportunities.sort((a, b) => b.spreadPct - a.spreadPct);
  res.json(opportunities);
});

router.get("/markets/:id/orderbook", async (req, res) => {
  const id = parseInt(req.params.id ?? "", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid market ID" });
    return;
  }

  const [market] = await db
    .select({
      id: marketsTable.id,
      symbol: marketsTable.symbol,
      exchangeId: marketsTable.exchangeId,
      exchangeName: exchangesTable.name,
    })
    .from(marketsTable)
    .innerJoin(exchangesTable, eq(marketsTable.exchangeId, exchangesTable.id))
    .where(eq(marketsTable.id, id))
    .limit(1);

  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  await fetchAndStoreOrderbook(id);

  const entries = await db
    .select()
    .from(orderbookEntriesTable)
    .where(eq(orderbookEntriesTable.marketId, id))
    .orderBy(asc(orderbookEntriesTable.side), asc(orderbookEntriesTable.level));

  const bids = entries
    .filter((e) => e.side === "bid")
    .map((e) => ({ level: e.level, price: e.price, quantity: e.quantity }));
  const asks = entries
    .filter((e) => e.side === "ask")
    .map((e) => ({ level: e.level, price: e.price, quantity: e.quantity }));

  const fetchedAt = entries[0]?.fetchedAt ?? null;

  res.json({
    marketId: market.id,
    symbol: market.symbol,
    exchangeId: market.exchangeId,
    exchangeName: market.exchangeName,
    bids,
    asks,
    fetchedAt,
  });
});

export default router;
