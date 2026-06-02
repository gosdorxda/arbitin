import type { ExchangeAdapter } from "./types";
import { lbankAdapter } from "./lbank";
import { mexcAdapter } from "./mexc";

const adapters: ExchangeAdapter[] = [
  lbankAdapter,
  mexcAdapter,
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
  pairUrlTemplate: getPairUrlTemplate(a.slug),
  isActive: true,
}));

function getBaseUrl(slug: string): string {
  const urls: Record<string, string> = {
    lbank: "https://api.lbkex.com",
    mexc: "https://api.mexc.com",
  };
  return urls[slug] ?? "";
}

function getLogoUrl(slug: string): string {
  const logos: Record<string, string> = {
    lbank: "https://lbank.com/favicon.ico",
    mexc: "https://www.mexc.com/favicon.ico",
  };
  return logos[slug] ?? "";
}

function getPairUrlTemplate(slug: string): string | null {
  const templates: Record<string, string> = {
    lbank: "https://www.lbank.com/en-US/trade/{base}_{quote}/",
    mexc: "https://www.mexc.com/en-US/exchange/{BASE}_{QUOTE}",
  };
  return templates[slug] ?? null;
}
