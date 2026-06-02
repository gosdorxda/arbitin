import { syncAllExchanges } from "./exchanges/fetcher";
import { logger } from "./logger";

const INTERVAL_MS = 30_000;

let timer: ReturnType<typeof setInterval> | null = null;

export function startScheduler(): void {
  if (timer) return;
  logger.info({ intervalMs: INTERVAL_MS }, "Exchange data scheduler started");

  const run = async () => {
    logger.info("Scheduler: syncing all exchanges");
    try {
      const results = await syncAllExchanges();
      const successful = results.filter((r) => r.success).length;
      const total = results.length;
      logger.info({ successful, total }, "Scheduler: sync complete");
    } catch (err) {
      logger.error({ err }, "Scheduler: sync failed");
    }
  };

  void run();
  timer = setInterval(() => void run(), INTERVAL_MS);
}

export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
    logger.info("Exchange data scheduler stopped");
  }
}
