import { db } from "@workspace/db";
import { exchangesTable } from "@workspace/db";
import { DEFAULT_EXCHANGES } from "./exchanges/registry";
import { logger } from "./logger";

export async function seedExchanges(): Promise<void> {
  for (const ex of DEFAULT_EXCHANGES) {
    await db
      .insert(exchangesTable)
      .values(ex)
      .onConflictDoNothing({ target: exchangesTable.slug });
  }
  logger.info({ count: DEFAULT_EXCHANGES.length }, "Exchanges seeded");
}
