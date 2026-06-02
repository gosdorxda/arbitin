import type { ExchangeAdapter } from "./types";
import { lbankAdapter } from "./lbank";

const adapters: ExchangeAdapter[] = [
  lbankAdapter,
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
    lbank: "https://api.lbkex.com",
  };
  return urls[slug] ?? "";
}

function getLogoUrl(slug: string): string {
  const logos: Record<string, string> = {
    lbank: "https://lbank.com/favicon.ico",
  };
  return logos[slug] ?? "";
}
