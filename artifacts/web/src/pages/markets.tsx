import { useState } from "react";
import { useListMarkets, getListMarketsQueryKey, useGetOrderbook, getGetOrderbookQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ExternalLink, BookOpen } from "lucide-react";
import { formatPrice, formatVolume, formatChange } from "@/lib/format";

export default function Markets() {
  const [search, setSearch] = useState("");
  const [selectedMarketId, setSelectedMarketId] = useState<number | null>(null);

  const { data: markets, isLoading } = useListMarkets(
    {},
    { query: { enabled: true, queryKey: getListMarketsQueryKey({}), refetchInterval: 30000 } }
  );

  const filteredMarkets = markets?.filter((m) =>
    m.symbol.toLowerCase().includes(search.toLowerCase()) ||
    m.exchangeSlug.toLowerCase().includes(search.toLowerCase())
  );

  const exchangeGroups = filteredMarkets?.reduce<Record<string, typeof filteredMarkets>>((acc, m) => {
    const key = m.exchangeSlug;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search coin or exchange..."
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {filteredMarkets && (
          <span className="text-xs text-muted-foreground">
            {filteredMarkets.length.toLocaleString()} pairs
          </span>
        )}
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[160px]">Symbol</TableHead>
                  <TableHead className="text-right">Last Price</TableHead>
                  <TableHead className="text-right">Bid</TableHead>
                  <TableHead className="text-right">Ask</TableHead>
                  <TableHead className="text-right">24h Vol (USD)</TableHead>
                  <TableHead className="text-right">24h Chg</TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : !exchangeGroups || Object.keys(exchangeGroups).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No markets found matching "{search}"
          </CardContent>
        </Card>
      ) : (
        Object.entries(exchangeGroups).map(([slug, rows]) => (
          <Card key={slug}>
            <CardHeader className="pb-0 pt-4 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Badge variant="outline" className="uppercase text-xs px-2">{slug}</Badge>
                <span className="text-muted-foreground font-normal">{rows.length.toLocaleString()} pairs</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[160px] pl-4">Symbol</TableHead>
                    <TableHead className="text-right">Last Price</TableHead>
                    <TableHead className="text-right">Bid</TableHead>
                    <TableHead className="text-right">Ask</TableHead>
                    <TableHead className="text-right">24h Vol (USD)</TableHead>
                    <TableHead className="text-right">24h Chg</TableHead>
                    <TableHead className="w-[50px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((market) => {
                    const chg = Number(market.ticker?.change24h || 0);
                    const isPositive = chg >= 0;
                    return (
                      <TableRow key={market.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-bold pl-4">
                          <div className="flex items-center gap-1.5">
                            {market.pairUrl ? (
                              <a
                                href={market.pairUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-primary hover:underline flex items-center gap-1 transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {market.baseAsset}
                                <ExternalLink className="w-3 h-3 opacity-60" />
                              </a>
                            ) : (
                              <span>{market.baseAsset}</span>
                            )}
                            <span className="text-muted-foreground font-normal text-xs">/{market.quoteAsset}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {formatPrice(market.ticker?.lastPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          {formatPrice(market.ticker?.bidPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          {formatPrice(market.ticker?.askPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {formatVolume(market.ticker?.volume24h)}
                        </TableCell>
                        <TableCell className={`text-right font-medium text-sm ${chg !== 0 ? (isPositive ? "text-profit" : "text-loss") : ""}`}>
                          {formatChange(market.ticker?.change24h)}
                        </TableCell>
                        <TableCell className="text-right pr-3">
                          <button
                            onClick={() => setSelectedMarketId(market.id)}
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title="View orderbook"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}

      <OrderbookModal
        marketId={selectedMarketId}
        onClose={() => setSelectedMarketId(null)}
      />
    </div>
  );
}

function OrderbookModal({ marketId, onClose }: { marketId: number | null; onClose: () => void }) {
  const { data: ob, isLoading } = useGetOrderbook(
    marketId as number,
    { query: { enabled: !!marketId, queryKey: getGetOrderbookQueryKey(marketId as number), refetchInterval: 5000 } }
  );

  return (
    <Dialog open={!!marketId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl font-mono">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-bold">
            Orderbook
            {ob && <Badge variant="secondary">{ob.symbol}</Badge>}
            {ob && <span className="text-xs text-muted-foreground font-normal">{ob.exchangeName}</span>}
          </DialogTitle>
          <DialogDescription>
            {ob?.fetchedAt ? `Fetched at ${new Date(ob.fetchedAt).toLocaleTimeString()}` : "Loading..."}
          </DialogDescription>
        </DialogHeader>

        {isLoading && !ob ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : ob ? (
          <div className="space-y-1">
            <div className="grid grid-cols-4 gap-2 text-[10px] font-bold text-muted-foreground px-2 pb-1 border-b">
              <span>#</span>
              <span className="text-right">Price</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Total (USD)</span>
            </div>

            <div className="text-[10px] font-semibold text-loss px-2 py-0.5">ASKS (sell)</div>
            {ob.asks.slice().reverse().map((ask, i) => {
              const price = parseFloat(ask.price);
              const qty = parseFloat(ask.quantity);
              const usd = price * qty;
              return (
                <div key={`ask-${i}`} className="grid grid-cols-4 gap-2 text-xs px-2 py-1 rounded hover:bg-muted/40 relative">
                  <div
                    className="absolute inset-y-0 right-0 bg-loss/8 rounded"
                    style={{ width: `${Math.min(80, (usd / (parseFloat(ob.asks[0]?.price ?? "1") * parseFloat(ob.asks[0]?.quantity ?? "1") * 3)) * 100)}%` }}
                  />
                  <span className="relative text-muted-foreground">{ob.asks.length - i}</span>
                  <span className="relative text-right text-loss">{formatPrice(ask.price)}</span>
                  <span className="relative text-right">{parseFloat(ask.quantity).toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
                  <span className="relative text-right font-semibold">{formatVolume(usd)}</span>
                </div>
              );
            })}

            <div className="border-t my-1" />

            <div className="text-[10px] font-semibold text-profit px-2 py-0.5">BIDS (buy)</div>
            {ob.bids.map((bid, i) => {
              const price = parseFloat(bid.price);
              const qty = parseFloat(bid.quantity);
              const usd = price * qty;
              return (
                <div key={`bid-${i}`} className="grid grid-cols-4 gap-2 text-xs px-2 py-1 rounded hover:bg-muted/40 relative">
                  <div
                    className="absolute inset-y-0 right-0 bg-profit/8 rounded"
                    style={{ width: `${Math.min(80, (usd / (parseFloat(ob.bids[0]?.price ?? "1") * parseFloat(ob.bids[0]?.quantity ?? "1") * 3)) * 100)}%` }}
                  />
                  <span className="relative text-muted-foreground">{i + 1}</span>
                  <span className="relative text-right text-profit">{formatPrice(bid.price)}</span>
                  <span className="relative text-right">{parseFloat(bid.quantity).toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
                  <span className="relative text-right font-semibold">{formatVolume(usd)}</span>
                </div>
              );
            })}

            <div className="border-t mt-2 pt-2 px-2 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-loss/10 rounded px-2 py-1">
                <div className="text-[10px] text-muted-foreground mb-0.5">Total Ask Liquidity</div>
                <div className="font-bold text-loss">
                  {formatVolume(ob.asks.reduce((s, a) => s + parseFloat(a.price) * parseFloat(a.quantity), 0))}
                </div>
              </div>
              <div className="bg-profit/10 rounded px-2 py-1">
                <div className="text-[10px] text-muted-foreground mb-0.5">Total Bid Liquidity</div>
                <div className="font-bold text-profit">
                  {formatVolume(ob.bids.reduce((s, b) => s + parseFloat(b.price) * parseFloat(b.quantity), 0))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground text-sm">No orderbook data available.</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
