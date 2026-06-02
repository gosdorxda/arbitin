import { useGetArbitrageOpportunities, getGetArbitrageOpportunitiesQueryKey, useListMarkets, getListMarketsQueryKey, useListExchanges, getListExchangesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, TrendingUp, AlertTriangle } from "lucide-react";

export default function Dashboard() {
  const { data: arbs, isLoading: arbsLoading } = useGetArbitrageOpportunities(
    { minSpreadPct: 0.1 },
    { query: { enabled: true, queryKey: getGetArbitrageOpportunitiesQueryKey({ minSpreadPct: 0.1 }), refetchInterval: 30000 } }
  );

  const { data: markets, isLoading: marketsLoading } = useListMarkets(
    {},
    { query: { enabled: true, queryKey: getListMarketsQueryKey({}), refetchInterval: 30000 } }
  );

  const { data: exchanges, isLoading: exchangesLoading } = useListExchanges(
    { query: { enabled: true, queryKey: getListExchangesQueryKey() } }
  );

  const totalMarkets = markets?.length || 0;
  const activeExchanges = exchanges?.filter((e) => e.isActive).length || 0;
  const topArb = arbs && arbs.length > 0 ? arbs[0] : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Markets</CardTitle>
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {marketsLoading ? <Skeleton className="h-8 w-20" /> : totalMarkets.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Tracked pairs across exchanges</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Exchanges</CardTitle>
            <ServerIcon className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {exchangesLoading ? <Skeleton className="h-8 w-20" /> : activeExchanges}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Providing live orderbook data</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top Opportunity</CardTitle>
            <TrendingUp className="w-4 h-4 text-profit" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-profit">
              {arbsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : topArb ? (
                `+${topArb.spreadPct.toFixed(2)}%`
              ) : (
                "0.00%"
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {topArb ? `${topArb.symbol} via ${topArb.buyExchangeName || topArb.buyExchangeSlug}` : "No opportunities found"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg uppercase tracking-wider">Live Arbitrage Opportunities</CardTitle>
        </CardHeader>
        <CardContent>
          {arbsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !arbs || arbs.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground flex flex-col items-center">
              <AlertTriangle className="w-8 h-8 mb-2 opacity-50" />
              <p>No profitable arbitrage opportunities right now.</p>
              <p className="text-xs mt-1">Waiting for spread &gt; 0.1%</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pair</TableHead>
                    <TableHead>Buy On</TableHead>
                    <TableHead>Sell On</TableHead>
                    <TableHead className="text-right">Spread (%)</TableHead>
                    <TableHead className="text-right">Profit Est.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {arbs.map((arb, i) => (
                    <TableRow key={`${arb.symbol}-${arb.buyExchange}-${arb.sellExchange}-${i}`}>
                      <TableCell className="font-medium">{arb.symbol}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold">{arb.buyExchangeSlug.toUpperCase()}</span>
                          <span className="text-xs text-muted-foreground">{Number(arb.buyPrice).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold">{arb.sellExchangeSlug.toUpperCase()}</span>
                          <span className="text-xs text-muted-foreground">{Number(arb.sellPrice).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium text-profit">
                        +{arb.spreadPct.toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(arb.spreadAbs).toLocaleString(undefined, { maximumFractionDigits: 4 })} {arb.quoteAsset}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ServerIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
      <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
      <line x1="6" x2="6.01" y1="6" y2="6" />
      <line x1="6" x2="6.01" y1="18" y2="18" />
    </svg>
  );
}
