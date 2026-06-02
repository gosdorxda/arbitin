import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface BybitTicker {
  symbol: string;
  lastPrice: string;
  bid1Price: string;
  ask1Price: string;
  volume24h: string;
  price24hPcnt: string;
}

const USDT_PAIRS = [
  "BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "ADAUSDT",
  "DOGEUSDT", "AVAXUSDT", "DOTUSDT", "MATICUSDT", "LINKUSDT",
  "LTCUSDT", "UNIUSDT", "ATOMUSDT", "ETCUSDT", "XLMUSDT",
  "BCHUSDT", "FILUSDT", "AAVEUSDT", "SANDUSDT", "NEARUSDT",
];

function parseSymbol(symbol: string): { baseAsset: string; quoteAsset: string } | null {
  for (const quote of ["USDT", "USDC", "BTC", "ETH"]) {
    if (symbol.endsWith(quote)) {
      return { baseAsset: symbol.slice(0, -quote.length), quoteAsset: quote };
    }
  }
  return null;
}

export const bybitAdapter: ExchangeAdapter = {
  slug: "bybit",
  name: "Bybit",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const url = "https://api.bybit.com/v5/market/tickers?category=spot";
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        retCode: number;
        result: { list: BybitTicker[] };
      };
      if (json.retCode !== 0) throw new Error(`Bybit error ${json.retCode}`);

      const targetSet = new Set(USDT_PAIRS);
      return json.result.list
        .filter((t) => targetSet.has(t.symbol))
        .map((t) => {
          const parsed = parseSymbol(t.symbol);
          if (!parsed) return null;
          const change24hPct = (parseFloat(t.price24hPcnt) * 100).toFixed(4);
          return {
            symbol: `${parsed.baseAsset}/${parsed.quoteAsset}`,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            lastPrice: t.lastPrice,
            bidPrice: t.bid1Price,
            askPrice: t.ask1Price,
            volume24h: t.volume24h,
            change24h: change24hPct,
          } satisfies TickerData;
        })
        .filter((t): t is TickerData => t !== null);
    } catch (err) {
      logger.error({ err, exchange: "bybit" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const bybitSymbol = symbol.replace("/", "");
      const url = `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${bybitSymbol}&limit=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        retCode: number;
        result: { b: [string, string][]; a: [string, string][] };
      };
      if (json.retCode !== 0) return null;
      return {
        symbol,
        bids: json.result.b.map(([price, quantity]) => ({ price, quantity })),
        asks: json.result.a.map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "bybit", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
