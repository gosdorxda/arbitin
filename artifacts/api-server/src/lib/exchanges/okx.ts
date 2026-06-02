import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface OkxTicker {
  instId: string;
  last: string;
  bidPx: string;
  askPx: string;
  vol24h: string;
  change24h?: string;
  sodUtc8?: string;
}

const USDT_PAIRS = [
  "BTC-USDT", "ETH-USDT", "OKB-USDT", "SOL-USDT", "XRP-USDT",
  "ADA-USDT", "DOGE-USDT", "AVAX-USDT", "DOT-USDT", "MATIC-USDT",
  "LINK-USDT", "LTC-USDT", "UNI-USDT", "ATOM-USDT", "ETC-USDT",
  "XLM-USDT", "BCH-USDT", "FIL-USDT", "AAVE-USDT", "SAND-USDT",
];

export const okxAdapter: ExchangeAdapter = {
  slug: "okx",
  name: "OKX",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const url = "https://www.okx.com/api/v5/market/tickers?instType=SPOT";
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { code: string; data: OkxTicker[] };
      if (json.code !== "0") throw new Error(`OKX error code ${json.code}`);

      const targetSet = new Set(USDT_PAIRS);
      return json.data
        .filter((t) => targetSet.has(t.instId))
        .map((t) => {
          const [baseAsset, quoteAsset] = t.instId.split("-");
          const sodPrice = parseFloat(t.sodUtc8 ?? "0");
          const lastPrice = parseFloat(t.last);
          const change24h = sodPrice > 0
            ? (((lastPrice - sodPrice) / sodPrice) * 100).toFixed(4)
            : "0";
          return {
            symbol: `${baseAsset}/${quoteAsset}`,
            baseAsset: baseAsset ?? "",
            quoteAsset: quoteAsset ?? "",
            lastPrice: t.last,
            bidPrice: t.bidPx,
            askPrice: t.askPx,
            volume24h: t.vol24h,
            change24h,
          } satisfies TickerData;
        });
    } catch (err) {
      logger.error({ err, exchange: "okx" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const instId = symbol.replace("/", "-");
      const url = `https://www.okx.com/api/v5/market/books?instId=${instId}&sz=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        code: string;
        data: Array<{ bids: [string, string, string, string][]; asks: [string, string, string, string][] }>;
      };
      if (json.code !== "0" || !json.data[0]) return null;
      const book = json.data[0];
      return {
        symbol,
        bids: book.bids.map(([price, quantity]) => ({ price, quantity })),
        asks: book.asks.map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "okx", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
