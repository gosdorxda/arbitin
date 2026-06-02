import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface LbankTickerItem {
  symbol: string;
  ticker: {
    high: string;
    vol: string;
    low: string;
    change: string;
    turnover: string;
    latest: string;
  };
  timestamp: number;
}

interface LbankTickersResponse {
  result: string;
  data: LbankTickerItem[];
  error_code: number;
}

interface LbankDepthResponse {
  result: string;
  data: {
    asks: [string, string][];
    bids: [string, string][];
  };
  error_code: number;
}

const USDT_PAIRS = [
  "btc_usdt", "eth_usdt", "xrp_usdt", "sol_usdt", "ada_usdt",
  "doge_usdt", "dot_usdt", "avax_usdt", "link_usdt", "ltc_usdt",
  "uni_usdt", "atom_usdt", "matic_usdt", "etc_usdt", "xlm_usdt",
  "bch_usdt", "near_usdt", "fil_usdt", "aave_usdt", "sand_usdt",
];

export const lbankAdapter: ExchangeAdapter = {
  slug: "lbank",
  name: "LBank",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const url = "https://api.lbkex.com/v2/ticker/24hr.do?symbol=all";
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as LbankTickersResponse;
      if (json.result !== "true") throw new Error(`LBank error code ${json.error_code}`);

      const targetSet = new Set(USDT_PAIRS);
      return json.data
        .filter((item) => targetSet.has(item.symbol))
        .map((item) => {
          const [base, quote] = item.symbol.split("_");
          if (!base || !quote) return null;
          const baseAsset = base.toUpperCase();
          const quoteAsset = quote.toUpperCase();
          return {
            symbol: `${baseAsset}/${quoteAsset}`,
            baseAsset,
            quoteAsset,
            lastPrice: item.ticker.latest,
            bidPrice: item.ticker.latest,
            askPrice: item.ticker.latest,
            volume24h: item.ticker.vol,
            change24h: item.ticker.change,
          } satisfies TickerData;
        })
        .filter((t): t is TickerData => t !== null);
    } catch (err) {
      logger.error({ err, exchange: "lbank" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const lbankSymbol = symbol.replace("/", "_").toLowerCase();
      const url = `https://api.lbkex.com/v2/depth.do?symbol=${lbankSymbol}&size=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as LbankDepthResponse;
      if (json.result !== "true") return null;
      return {
        symbol,
        bids: json.data.bids.map(([price, quantity]) => ({ price, quantity })),
        asks: json.data.asks.map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "lbank", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
