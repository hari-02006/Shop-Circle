import { Router, type IRouter } from "express";
import { db, servicesTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, or, sql } from "drizzle-orm";
import {
  CreateServiceBody,
  UpdateServiceBody,
  ListServicesQueryParams,
} from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router: IRouter = Router();

function mapService(s: typeof servicesTable.$inferSelect, vendorName: string) {
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    category: s.category,
    price: parseFloat(s.price),
    priceUnit: s.priceUnit,
    imageUrl: s.imageUrl ?? null,
    location: s.location,
    status: s.status,
    vendorId: s.vendorId,
    vendorName,
    rating: s.rating ? parseFloat(s.rating) : null,
    reviewCount: s.reviewCount,
    bookingCount: s.bookingCount,
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/services", async (req, res): Promise<void> => {
  const params = ListServicesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { category, search, minPrice, maxPrice, page = 1, limit = 12 } = params.data;

  const conditions = [eq(servicesTable.status, "approved")];
  if (category) conditions.push(eq(servicesTable.category, category));
  if (search) {
    conditions.push(
      or(
        ilike(servicesTable.title, `%${search}%`),
        ilike(servicesTable.description, `%${search}%`),
        ilike(servicesTable.location, `%${search}%`)
      )!
    );
  }
  if (minPrice != null) conditions.push(gte(servicesTable.price, String(minPrice)));
  if (maxPrice != null) conditions.push(lte(servicesTable.price, String(maxPrice)));

  const offset = (page - 1) * limit;

  const [services, totalResult] = await Promise.all([
    db.select().from(servicesTable)
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(servicesTable.createdAt),
    db.select({ count: sql<number>`count(*)::int` })
      .from(servicesTable)
      .where(and(...conditions)),
  ]);

  const vendorIds = [...new Set(services.map(s => s.vendorId))];
  const vendors = vendorIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
        .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${vendorIds.map(id => `'${id}'`).join(",")}]::uuid[]`)})`)
    : [];
  const vendorMap = Object.fromEntries(vendors.map(v => [v.id, v.name]));

  const total = totalResult[0]?.count ?? 0;

  res.json({
    services: services.map(s => mapService(s, vendorMap[s.vendorId] ?? "Unknown Vendor")),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
});

router.get("/services/featured", async (_req, res): Promise<void> => {
  const services = await db.select().from(servicesTable)
    .where(eq(servicesTable.status, "approved"))
    .orderBy(sql`${servicesTable.bookingCount} DESC, ${servicesTable.rating} DESC NULLS LAST`)
    .limit(8);

  const vendorIds = [...new Set(services.map(s => s.vendorId))];
  const vendors = vendorIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
        .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${vendorIds.map(id => `'${id}'`).join(",")}]::uuid[]`)})`)
    : [];
  const vendorMap = Object.fromEntries(vendors.map(v => [v.id, v.name]));

  res.json(services.map(s => mapService(s, vendorMap[s.vendorId] ?? "Unknown Vendor")));
});

router.get("/services/:serviceId", async (req, res): Promise<void> => {
  const serviceId = Array.isArray(req.params.serviceId) ? req.params.serviceId[0] : req.params.serviceId;
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, serviceId));
  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }
  const [vendor] = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(eq(usersTable.id, service.vendorId));
  res.json(mapService(service, vendor?.name ?? "Unknown Vendor"));
});

router.post("/services", requireAuth, requireRole("vendor"), async (req, res): Promise<void> => {
  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [service] = await db.insert(servicesTable).values({
    ...parsed.data,
    price: String(parsed.data.price),
    vendorId: req.user!.userId,
    status: "pending",
  }).returning();

  const [vendor] = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(eq(usersTable.id, service.vendorId));
  res.status(201).json(mapService(service, vendor?.name ?? "Unknown Vendor"));
});

router.put("/services/:serviceId", requireAuth, async (req, res): Promise<void> => {
  const serviceId = Array.isArray(req.params.serviceId) ? req.params.serviceId[0] : req.params.serviceId;
  const parsed = UpdateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, serviceId));
  if (!existing) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  if (req.user!.role !== "admin" && existing.vendorId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.price != null) updateData.price = String(parsed.data.price);

  const [updated] = await db.update(servicesTable).set(updateData).where(eq(servicesTable.id, serviceId)).returning();
  const [vendor] = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(eq(usersTable.id, updated.vendorId));
  res.json(mapService(updated, vendor?.name ?? "Unknown Vendor"));
});

router.delete("/services/:serviceId", requireAuth, async (req, res): Promise<void> => {
  const serviceId = Array.isArray(req.params.serviceId) ? req.params.serviceId[0] : req.params.serviceId;
  const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, serviceId));
  if (!existing) {
    res.status(404).json({ error: "Service not found" });
    return;
  }
  if (req.user!.role !== "admin" && existing.vendorId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(servicesTable).where(eq(servicesTable.id, serviceId));
  res.sendStatus(204);
});

export default router;
