import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface MexcTickerItem {
  symbol: string;
  lastPrice: string;
  bidPrice: string;
  askPrice: string;
  volume: string;
  quoteVolume: string;
  priceChangePercent: string;
}

interface MexcDepthResponse {
  bids: [string, string][];
  asks: [string, string][];
}

export const mexcAdapter: ExchangeAdapter = {
  slug: "mexc",
  name: "MEXC",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const url = "https://api.mexc.com/api/v3/ticker/24hr";
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as MexcTickerItem[];

      return json
        .map((item) => {
          const sym = item.symbol;
          let baseAsset: string;
          let quoteAsset: string;

          const quoteSuffixes = ["USDT", "USDC", "BTC", "ETH", "BNB"];
          const matched = quoteSuffixes.find((q) => sym.endsWith(q));
          if (!matched) return null;

          quoteAsset = matched;
          baseAsset = sym.slice(0, sym.length - matched.length);
          if (!baseAsset) return null;

          return {
            symbol: `${baseAsset}/${quoteAsset}`,
            baseAsset,
            quoteAsset,
            lastPrice: item.lastPrice,
            bidPrice: item.bidPrice,
            askPrice: item.askPrice,
            volume24h: item.quoteVolume,
            change24h: item.priceChangePercent,
          } satisfies TickerData;
        })
        .filter((t): t is TickerData => t !== null);
    } catch (err) {
      logger.error({ err, exchange: "mexc" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const mexcSymbol = symbol.replace("/", "");
      const url = `https://api.mexc.com/api/v3/depth?symbol=${mexcSymbol}&limit=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as MexcDepthResponse;
      return {
        symbol,
        bids: json.bids.map(([price, quantity]) => ({ price, quantity })),
        asks: json.asks.map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "mexc", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
