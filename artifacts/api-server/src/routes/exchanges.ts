import { Router } from "express";
import { db } from "@workspace/db";
import { exchangesTable, marketsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { syncExchange, syncAllExchanges } from "../lib/exchanges/fetcher";

const router = Router();

router.get("/exchanges", async (req, res) => {
  const exchanges = await db
    .select({
      id: exchangesTable.id,
      name: exchangesTable.name,
      slug: exchangesTable.slug,
      baseUrl: exchangesTable.baseUrl,
      logoUrl: exchangesTable.logoUrl,
      isActive: exchangesTable.isActive,
      createdAt: exchangesTable.createdAt,
      updatedAt: exchangesTable.updatedAt,
      marketCount: sql<number>`cast(count(${marketsTable.id}) as int)`,
    })
    .from(exchangesTable)
    .leftJoin(marketsTable, eq(marketsTable.exchangeId, exchangesTable.id))
    .groupBy(exchangesTable.id)
    .orderBy(exchangesTable.name);
  res.json(exchanges);
});

const createExchangeBody = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  baseUrl: z.string().url(),
  logoUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().default(true),
});

router.post("/exchanges", async (req, res) => {
  const result = createExchangeBody.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation failed", details: result.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(exchangesTable)
    .where(eq(exchangesTable.slug, result.data.slug))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: `Exchange with slug '${result.data.slug}' already exists` });
    return;
  }

  const [exchange] = await db
    .insert(exchangesTable)
    .values({ ...result.data, logoUrl: result.data.logoUrl ?? null })
    .returning();

  res.status(201).json(exchange);
});

const updateExchangeBody = z.object({
  name: z.string().min(1).max(100).optional(),
  logoUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

router.patch("/exchanges/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid exchange ID" });
    return;
  }

  const result = updateExchangeBody.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation failed", details: result.error.message });
    return;
  }

  if (Object.keys(result.data).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [exchange] = await db
    .update(exchangesTable)
    .set({ ...result.data, updatedAt: new Date() })
    .where(eq(exchangesTable.id, id))
    .returning();

  if (!exchange) {
    res.status(404).json({ error: "Exchange not found" });
    return;
  }

  res.json(exchange);
});

router.delete("/exchanges/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid exchange ID" });
    return;
  }

  const [deleted] = await db
    .delete(exchangesTable)
    .where(eq(exchangesTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Exchange not found" });
    return;
  }

  res.status(204).send();
});

router.post("/exchanges/sync-all", async (req, res) => {
  const results = await syncAllExchanges();
  res.json(results);
});

router.post("/exchanges/:id/sync", async (req, res) => {
  const id = parseInt(req.params.id ?? "", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid exchange ID" });
    return;
  }

  const result = await syncExchange(id);

  if (!result.success && result.error === "Exchange not found") {
    res.status(404).json({ error: result.error });
    return;
  }

  if (!result.success && (result.error?.includes("inactive") || result.error?.includes("No adapter"))) {
    res.status(400).json({ error: result.error });
    return;
  }

  res.json(result);
});

export default router;
