export interface TickerData {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  lastPrice: string;
  bidPrice: string;
  askPrice: string;
  volume24h: string;
  change24h: string;
}

export interface OrderbookLevel {
  price: string;
  quantity: string;
}

export interface OrderbookData {
  symbol: string;
  bids: OrderbookLevel[];
  asks: OrderbookLevel[];
}

export interface ExchangeAdapter {
  slug: string;
  name: string;
  fetchTickers(): Promise<TickerData[]>;
  fetchOrderbook(symbol: string): Promise<OrderbookData | null>;
}
