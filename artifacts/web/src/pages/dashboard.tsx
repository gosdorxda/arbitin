import { useState } from "react";
import { useListExchanges, getListExchangesQueryKey, useSyncExchange, useSyncAllExchanges } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Play, Database, CheckCircle2, Clock } from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<Record<number, number>>({});

  const { data: exchanges, isLoading } = useListExchanges({
    query: { enabled: true, queryKey: getListExchangesQueryKey(), refetchInterval: 10000 }
  });

  const syncExchange = useSyncExchange({
    mutation: {
      onSuccess: (res) => {
        setSyncingId(null);
        setLastSyncResult((prev) => ({ ...prev, [res.exchangeId]: res.marketsUpdated }));
        queryClient.invalidateQueries({ queryKey: getListExchangesQueryKey() });
        toast({
          title: "Sync complete",
          description: `${res.exchangeName}: ${res.marketsUpdated} markets updated.`,
        });
      },
      onError: (err) => {
        setSyncingId(null);
        toast({ title: "Sync failed", description: err.error || "Unknown error", variant: "destructive" });
      },
    },
  });

  const syncAll = useSyncAllExchanges({
    mutation: {
      onSuccess: (results) => {
        setSyncingAll(false);
        const map: Record<number, number> = {};
        results.forEach((r) => { map[r.exchangeId] = r.marketsUpdated; });
        setLastSyncResult(map);
        queryClient.invalidateQueries({ queryKey: getListExchangesQueryKey() });
        const total = results.reduce((s, r) => s + r.marketsUpdated, 0);
        toast({ title: "Sync all complete", description: `${total} markets updated across ${results.length} exchanges.` });
      },
      onError: (err) => {
        setSyncingAll(false);
        toast({ title: "Sync failed", description: err.message || "Unknown error", variant: "destructive" });
      },
    },
  });

  const handleSync = (id: number) => {
    setSyncingId(id);
    syncExchange.mutate({ id });
  };

  const handleSyncAll = () => {
    setSyncingAll(true);
    syncAll.mutate();
  };

  const activeCount = exchanges?.filter((e) => e.isActive).length ?? 0;
  const totalMarkets = exchanges?.reduce((s, e) => s + (e.marketCount ?? 0), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">Overview of configured data sources</p>
        </div>
        <Button onClick={handleSyncAll} disabled={syncingAll || isLoading} className="gap-2">
          <RefreshCw className={`w-4 h-4 ${syncingAll ? "animate-spin" : ""}`} />
          Fetch All
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Exchanges</CardTitle>
            <Database className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {isLoading ? <Skeleton className="h-9 w-12" /> : activeCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Connected data sources</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Markets</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {isLoading ? <Skeleton className="h-9 w-20" /> : totalMarkets.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">USDT pairs tracked</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Exchange Sources</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {isLoading
            ? Array.from({ length: 2 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-40 mt-1" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </CardContent>
                </Card>
              ))
            : exchanges?.map((exchange) => {
                const isSyncing = syncingId === exchange.id || syncingAll;
                const lastResult = lastSyncResult[exchange.id];
                return (
                  <Card key={exchange.id} className={`transition-all ${!exchange.isActive ? "opacity-60" : ""}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          {exchange.name}
                          {exchange.isActive
                            ? <Badge className="text-[10px] px-1.5 h-4 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">ACTIVE</Badge>
                            : <Badge variant="outline" className="text-[10px] px-1.5 h-4 text-muted-foreground">INACTIVE</Badge>
                          }
                        </CardTitle>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5 h-7 text-xs"
                          onClick={() => handleSync(exchange.id)}
                          disabled={!exchange.isActive || isSyncing}
                        >
                          <Play className={`w-3 h-3 ${isSyncing ? "animate-pulse text-primary" : ""}`} />
                          {isSyncing ? "Fetching..." : "Fetch"}
                        </Button>
                      </div>
                      <CardDescription className="font-mono text-xs">{exchange.baseUrl}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-0">
                      <div className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2">
                        <span className="text-xs text-muted-foreground">Markets (USDT)</span>
                        <span className="font-mono font-bold text-sm">
                          {exchange.marketCount?.toLocaleString() ?? "—"}
                        </span>
                      </div>
                      {lastResult !== undefined && (
                        <div className="flex items-center justify-between rounded-md bg-emerald-500/10 border border-emerald-500/20 px-3 py-2">
                          <span className="text-xs text-emerald-400">Last fetch updated</span>
                          <span className="font-mono font-bold text-sm text-emerald-400">{lastResult.toLocaleString()} markets</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
                        <Clock className="w-3 h-3" />
                        <span>Last synced: {new Date(exchange.updatedAt).toLocaleString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
        </div>
      </div>
    </div>
  );
}
