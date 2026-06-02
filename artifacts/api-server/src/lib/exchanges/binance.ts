import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface BinanceTicker {
  symbol: string;
  lastPrice: string;
  bidPrice: string;
  askPrice: string;
  volume: string;
  priceChangePercent: string;
}

const USDT_PAIRS = [
  "BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT",
  "ADAUSDT", "DOGEUSDT", "AVAXUSDT", "DOTUSDT", "MATICUSDT",
  "LINKUSDT", "LTCUSDT", "UNIUSDT", "ATOMUSDT", "ETCUSDT",
  "XLMUSDT", "BCHUSDT", "FILUSDT", "AAVEUSDT", "SANDUSDT",
];

function parseSymbol(symbol: string): { baseAsset: string; quoteAsset: string } | null {
  for (const quote of ["USDT", "BUSD", "BTC", "ETH", "BNB"]) {
    if (symbol.endsWith(quote)) {
      return { baseAsset: symbol.slice(0, -quote.length), quoteAsset: quote };
    }
  }
  return null;
}

export const binanceAdapter: ExchangeAdapter = {
  slug: "binance",
  name: "Binance",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const symbols = JSON.stringify(USDT_PAIRS);
      const url = `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(symbols)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as BinanceTicker[];
      return data
        .map((t) => {
          const parsed = parseSymbol(t.symbol);
          if (!parsed) return null;
          return {
            symbol: `${parsed.baseAsset}/${parsed.quoteAsset}`,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            lastPrice: t.lastPrice,
            bidPrice: t.bidPrice,
            askPrice: t.askPrice,
            volume24h: t.volume,
            change24h: t.priceChangePercent,
          } satisfies TickerData;
        })
        .filter((t): t is TickerData => t !== null);
    } catch (err) {
      logger.error({ err, exchange: "binance" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const binanceSymbol = symbol.replace("/", "");
      const url = `https://api.binance.com/api/v3/depth?symbol=${binanceSymbol}&limit=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { bids: [string, string][]; asks: [string, string][] };
      return {
        symbol,
        bids: data.bids.map(([price, quantity]) => ({ price, quantity })),
        asks: data.asks.map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "binance", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
