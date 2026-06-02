import type { ExchangeAdapter } from "./types";
import { binanceAdapter } from "./binance";
import { okxAdapter } from "./okx";
import { bybitAdapter } from "./bybit";
import { indodaxAdapter } from "./indodax";

const adapters: ExchangeAdapter[] = [
  binanceAdapter,
  okxAdapter,
  bybitAdapter,
  indodaxAdapter,
];

const adapterMap = new Map<string, ExchangeAdapter>(
  adapters.map((a) => [a.slug, a]),
);

export function getAdapter(slug: string): ExchangeAdapter | undefined {
  return adapterMap.get(slug);
}

export function listAdapters(): ExchangeAdapter[] {
  return adapters;
}

export const DEFAULT_EXCHANGES = adapters.map((a) => ({
  name: a.name,
  slug: a.slug,
  baseUrl: getBaseUrl(a.slug),
  logoUrl: getLogoUrl(a.slug),
  isActive: true,
}));

function getBaseUrl(slug: string): string {
  const urls: Record<string, string> = {
    binance: "https://api.binance.com",
    okx: "https://www.okx.com",
    bybit: "https://api.bybit.com",
    indodax: "https://indodax.com",
  };
  return urls[slug] ?? "";
}

function getLogoUrl(slug: string): string {
  const logos: Record<string, string> = {
    binance: "https://cryptologos.cc/logos/binance-coin-bnb-logo.png",
    okx: "https://cryptologos.cc/logos/okb-okb-logo.png",
    bybit: "https://s1.bybit.com/common/icon/icon_bybit_96.png",
    indodax: "https://indodax.com/favicon.ico",
  };
  return logos[slug] ?? "";
}
