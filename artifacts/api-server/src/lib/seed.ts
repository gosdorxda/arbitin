import { db } from "@workspace/db";
import { exchangesTable } from "@workspace/db";
import { notInArray, eq } from "drizzle-orm";
import { DEFAULT_EXCHANGES } from "./exchanges/registry";
import { logger } from "./logger";

export async function seedExchanges(): Promise<void> {
  const activeSlugs = DEFAULT_EXCHANGES.map((e) => e.slug);

  const removed = await db
    .delete(exchangesTable)
    .where(notInArray(exchangesTable.slug, activeSlugs))
    .returning();

  if (removed.length > 0) {
    logger.info({ removed: removed.map((e) => e.slug) }, "Removed stale exchanges");
  }

  for (const ex of DEFAULT_EXCHANGES) {
    await db
      .insert(exchangesTable)
      .values(ex)
      .onConflictDoUpdate({
        target: exchangesTable.slug,
        set: { name: ex.name, baseUrl: ex.baseUrl, logoUrl: ex.logoUrl, pairUrlTemplate: ex.pairUrlTemplate, isActive: ex.isActive },
      });
  }

  logger.info({ count: DEFAULT_EXCHANGES.length }, "Exchanges seeded");
}
