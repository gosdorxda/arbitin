import { logger } from "../logger";
import type { ExchangeAdapter, TickerData, OrderbookData } from "./types";

interface IndodaxTicker {
  high: string;
  low: string;
  vol_idr: string;
  vol_btc?: string;
  last: string;
  buy: string;
  sell: string;
  server_time: number;
}

interface IndodaxTickersResponse {
  tickers: Record<string, IndodaxTicker>;
}

const IDR_PAIRS = [
  "btc_idr", "eth_idr", "sol_idr", "xrp_idr", "ada_idr",
  "doge_idr", "dot_idr", "link_idr", "ltc_idr", "matic_idr",
  "avax_idr", "atom_idr", "near_idr", "uni_idr", "xlm_idr",
];

export const indodaxAdapter: ExchangeAdapter = {
  slug: "indodax",
  name: "Indodax",

  async fetchTickers(): Promise<TickerData[]> {
    try {
      const url = "https://indodax.com/api/tickers";
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as IndodaxTickersResponse;

      return IDR_PAIRS.flatMap((pair) => {
        const ticker = json.tickers[pair];
        if (!ticker) return [];
        const [base, quote] = pair.split("_");
        if (!base || !quote) return [];
        const baseAsset = base.toUpperCase();
        const quoteAsset = quote.toUpperCase();
        return [
          {
            symbol: `${baseAsset}/${quoteAsset}`,
            baseAsset,
            quoteAsset,
            lastPrice: ticker.last,
            bidPrice: ticker.buy,
            askPrice: ticker.sell,
            volume24h: ticker.vol_idr,
            change24h: "0",
          } satisfies TickerData,
        ];
      });
    } catch (err) {
      logger.error({ err, exchange: "indodax" }, "Failed to fetch tickers");
      return [];
    }
  },

  async fetchOrderbook(symbol: string): Promise<OrderbookData | null> {
    try {
      const [base, quote] = symbol.split("/");
      if (!base || !quote) return null;
      const pair = `${base.toLowerCase()}_${quote.toLowerCase()}`;
      const url = `https://indodax.com/api/${pair}/depth`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { buy: [string, string][]; sell: [string, string][] };
      return {
        symbol,
        bids: json.buy.slice(0, 5).map(([price, quantity]) => ({ price, quantity })),
        asks: json.sell.slice(0, 5).map(([price, quantity]) => ({ price, quantity })),
      };
    } catch (err) {
      logger.error({ err, exchange: "indodax", symbol }, "Failed to fetch orderbook");
      return null;
    }
  },
};
