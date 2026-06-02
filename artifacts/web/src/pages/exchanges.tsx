import { useListExchanges, getListExchangesQueryKey, useUpdateExchange, useSyncExchange, useSyncAllExchanges } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Play } from "lucide-react";
import { useState } from "react";

export default function Exchanges() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingId, setSyncingId] = useState<number | null>(null);

  const { data: exchanges, isLoading } = useListExchanges({
    query: { enabled: true, queryKey: getListExchangesQueryKey() }
  });

  const updateExchange = useUpdateExchange({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExchangesQueryKey() });
        toast({ title: "Exchange updated", description: "Status changed successfully." });
      },
      onError: (err) => {
        toast({ title: "Failed to update", description: err.error || "Unknown error", variant: "destructive" });
      }
    }
  });

  const syncExchange = useSyncExchange({
    mutation: {
      onSuccess: (res) => {
        setSyncingId(null);
        toast({ 
          title: "Sync complete", 
          description: `Synced ${res.marketsUpdated} markets for ${res.exchangeName}.` 
        });
      },
      onError: (err) => {
        setSyncingId(null);
        toast({ title: "Sync failed", description: err.error || "Unknown error", variant: "destructive" });
      }
    }
  });

  const syncAll = useSyncAllExchanges({
    mutation: {
      onSuccess: (res) => {
        setSyncingAll(false);
        const total = res.reduce((acc, r) => acc + r.marketsUpdated, 0);
        toast({ 
          title: "Global sync complete", 
          description: `Synced ${total} markets across ${res.length} exchanges.` 
        });
      },
      onError: (err) => {
        setSyncingAll(false);
        toast({ title: "Global sync failed", description: err.message || "Unknown error", variant: "destructive" });
      }
    }
  });

  const handleToggle = (id: number, isActive: boolean) => {
    updateExchange.mutate({ id, data: { isActive } });
  };

  const handleSync = (id: number) => {
    setSyncingId(id);
    syncExchange.mutate({ id });
  };

  const handleSyncAll = () => {
    setSyncingAll(true);
    syncAll.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Exchange Integrations</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage API connections and data sync</p>
        </div>
        <Button 
          onClick={handleSyncAll} 
          disabled={syncingAll || isLoading}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${syncingAll ? 'animate-spin' : ''}`} />
          Sync All Active
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[60px]">Status</TableHead>
                <TableHead>Exchange</TableHead>
                <TableHead>Base URL</TableHead>
                <TableHead className="text-right">Markets</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-10" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : exchanges?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-32 text-muted-foreground">
                    No exchanges configured.
                  </TableCell>
                </TableRow>
              ) : (
                exchanges?.map((exchange) => (
                  <TableRow key={exchange.id}>
                    <TableCell>
                      <Switch 
                        checked={exchange.isActive}
                        onCheckedChange={(checked) => handleToggle(exchange.id, checked)}
                        disabled={updateExchange.isPending}
                      />
                    </TableCell>
                    <TableCell className="font-bold">
                      <div className="flex items-center gap-2">
                        {exchange.name}
                        {exchange.isActive && <Badge variant="default" className="text-[10px] px-1 h-4">ACTIVE</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {exchange.baseUrl}
                    </TableCell>
                    <TableCell className="text-right">
                      {exchange.marketCount != null ? (
                        <span className="font-mono font-semibold">{exchange.marketCount.toLocaleString()}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(exchange.updatedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleSync(exchange.id)}
                        disabled={!exchange.isActive || syncingId === exchange.id || syncingAll}
                        className="gap-2"
                      >
                        <Play className={`w-3 h-3 ${(syncingId === exchange.id || syncingAll) ? 'animate-pulse text-primary' : ''}`} />
                        Sync
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
