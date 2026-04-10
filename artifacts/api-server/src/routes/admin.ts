import { Router, type IRouter } from "express";
import { db, usersTable, servicesTable, bookingsTable, paymentsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { UpdateUserBody, ApproveServiceBody } from "@workspace/api-zod";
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

router.get("/admin/dashboard", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const [users, services, bookings, payments] = await Promise.all([
    db.select().from(usersTable),
    db.select().from(servicesTable),
    db.select().from(bookingsTable),
    db.select().from(paymentsTable),
  ]);

  const totalUsers = users.filter(u => u.role === "user").length;
  const totalVendors = users.filter(u => u.role === "vendor").length;
  const pendingServices = services.filter(s => s.status === "pending").length;
  const totalRevenue = payments.filter(p => p.status === "completed").reduce((sum, p) => sum + parseFloat(p.amount), 0);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyRevenue = payments.filter(p => p.status === "completed" && p.createdAt >= monthStart)
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const categories = ["rental", "stay", "shopping"];
  const bookingsByCategory = categories.map(cat => ({
    category: cat,
    count: bookings.filter(b => {
      const service = services.find(s => s.id === b.serviceId);
      return service?.category === cat;
    }).length,
  }));

  const recentPaymentsRaw = payments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10);
  const userMap = Object.fromEntries(users.map(u => [u.id, u.name]));
  const recentTransactions = recentPaymentsRaw.map(p => ({
    id: p.id,
    bookingId: p.bookingId,
    userId: p.userId,
    userName: userMap[p.userId] ?? "Unknown",
    amount: parseFloat(p.amount),
    currency: p.currency,
    status: p.status,
    paymentMethod: p.paymentMethod,
    transactionId: p.transactionId ?? null,
    createdAt: p.createdAt.toISOString(),
  }));

  res.json({
    totalUsers,
    totalVendors,
    totalServices: services.length,
    pendingServices,
    totalBookings: bookings.length,
    totalRevenue,
    monthlyRevenue,
    bookingsByCategory,
    recentTransactions,
  });
});

router.get("/admin/users", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(sql`${usersTable.createdAt} DESC`);
  res.json(users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    businessName: u.businessName ?? null,
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
  })));
});

router.put("/admin/users/:userId", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }

  const [updated] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, userId)).returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: updated.role,
    businessName: updated.businessName ?? null,
    isActive: updated.isActive,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.delete("/admin/users/:userId", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!existing) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  res.sendStatus(204);
});

router.get("/admin/services", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const services = await db.select().from(servicesTable).orderBy(sql`${servicesTable.createdAt} DESC`);
  const vendorIds = [...new Set(services.map(s => s.vendorId))];
  const vendors = vendorIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
        .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${vendorIds.map(id => `'${id}'`).join(",")}]::uuid[]`)})`)
    : [];
  const vendorMap = Object.fromEntries(vendors.map(v => [v.id, v.name]));
  res.json(services.map(s => mapService(s, vendorMap[s.vendorId] ?? "Unknown")));
});

router.put("/admin/services/:serviceId/approve", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const serviceId = Array.isArray(req.params.serviceId) ? req.params.serviceId[0] : req.params.serviceId;
  const parsed = ApproveServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }

  const [updated] = await db.update(servicesTable)
    .set({ status: parsed.data.status })
    .where(eq(servicesTable.id, serviceId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  const [vendor] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, updated.vendorId));
  res.json(mapService(updated, vendor?.name ?? "Unknown"));
});

router.get("/admin/transactions", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const payments = await db.select().from(paymentsTable).orderBy(sql`${paymentsTable.createdAt} DESC`);
  const userIds = [...new Set(payments.map(p => p.userId))];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
        .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${userIds.map(id => `'${id}'`).join(",")}]::uuid[]`)})`)
    : [];
  const userMap = Object.fromEntries(users.map(u => [u.id, u.name]));

  res.json(payments.map(p => ({
    id: p.id,
    bookingId: p.bookingId,
    userId: p.userId,
    userName: userMap[p.userId] ?? "Unknown",
    amount: parseFloat(p.amount),
    currency: p.currency,
    status: p.status,
    paymentMethod: p.paymentMethod,
    transactionId: p.transactionId ?? null,
    createdAt: p.createdAt.toISOString(),
  })));
});

export default router;
