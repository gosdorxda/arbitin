import { useState } from "react";
import { useListMarkets, getListMarketsQueryKey, useGetOrderbook, getGetOrderbookQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search markets..."
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[150px]">Symbol</TableHead>
                <TableHead>Exchange</TableHead>
                <TableHead className="text-right">Last Price</TableHead>
                <TableHead className="text-right">Bid</TableHead>
                <TableHead className="text-right">Ask</TableHead>
                <TableHead className="text-right">24h Vol</TableHead>
                <TableHead className="text-right">24h Chg</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : filteredMarkets?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-32 text-muted-foreground">
                    No markets found matching "{search}"
                  </TableCell>
                </TableRow>
              ) : (
                filteredMarkets?.map((market) => {
                  const chg = Number(market.ticker?.change24h || 0);
                  const isPositive = chg >= 0;
                  return (
                    <TableRow 
                      key={market.id} 
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setSelectedMarketId(market.id)}
                    >
                      <TableCell className="font-bold">{market.symbol}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {market.exchangeSlug}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {market.ticker?.lastPrice ? Number(market.ticker.lastPrice).toLocaleString(undefined, { maximumFractionDigits: 6 }) : "-"}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {market.ticker?.bidPrice ? Number(market.ticker.bidPrice).toLocaleString(undefined, { maximumFractionDigits: 6 }) : "-"}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {market.ticker?.askPrice ? Number(market.ticker.askPrice).toLocaleString(undefined, { maximumFractionDigits: 6 }) : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {market.ticker?.volume24h ? Number(market.ticker.volume24h).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "-"}
                      </TableCell>
                      <TableCell className={`text-right font-medium ${chg !== 0 ? (isPositive ? "text-profit" : "text-loss") : ""}`}>
                        {chg > 0 ? "+" : ""}{chg.toFixed(2)}%
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <OrderbookPanel 
        marketId={selectedMarketId} 
        onClose={() => setSelectedMarketId(null)} 
      />
    </div>
  );
}

function OrderbookPanel({ marketId, onClose }: { marketId: number | null, onClose: () => void }) {
  const { data: ob, isLoading } = useGetOrderbook(
    marketId as number,
    { query: { enabled: !!marketId, queryKey: getGetOrderbookQueryKey(marketId as number), refetchInterval: 5000 } }
  );

  return (
    <Sheet open={!!marketId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-[400px] sm:w-[540px] font-mono">
        <SheetHeader className="mb-6">
          <SheetTitle className="flex items-center gap-2">
            Orderbook
            {ob && <Badge variant="secondary">{ob.symbol}</Badge>}
          </SheetTitle>
          <SheetDescription>
            {ob ? `Live data from ${ob.exchangeName}` : "Loading orderbook..."}
          </SheetDescription>
        </SheetHeader>

        {isLoading && !ob ? (
          <div className="space-y-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : ob ? (
          <div className="space-y-6">
            <div>
              <div className="text-xs font-bold text-muted-foreground mb-2 flex justify-between">
                <span>PRICE</span>
                <span>QTY</span>
              </div>
              
              <div className="space-y-[1px]">
                {ob.asks.slice().reverse().map((ask, i) => (
                  <div key={`ask-${i}`} className="flex justify-between text-sm py-1 px-2 relative group hover:bg-muted/50">
                    <div className="absolute inset-y-0 right-0 bg-loss/10" style={{ width: `${Math.min(100, Number(ask.quantity) * 10)}%` }} />
                    <span className="text-loss relative z-10">{Number(ask.price).toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
                    <span className="relative z-10">{Number(ask.quantity).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="border-t border-border my-2"></div>

            <div>
              <div className="space-y-[1px]">
                {ob.bids.map((bid, i) => (
                  <div key={`bid-${i}`} className="flex justify-between text-sm py-1 px-2 relative group hover:bg-muted/50">
                    <div className="absolute inset-y-0 right-0 bg-profit/10" style={{ width: `${Math.min(100, Number(bid.quantity) * 10)}%` }} />
                    <span className="text-profit relative z-10">{Number(bid.price).toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
                    <span className="relative z-10">{Number(bid.quantity).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            No orderbook data available.
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
