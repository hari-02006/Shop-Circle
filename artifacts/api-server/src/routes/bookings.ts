import { Router, type IRouter } from "express";
import { db, bookingsTable, servicesTable, usersTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateBookingBody,
  UpdateBookingStatusBody,
  ListBookingsQueryParams,
} from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router: IRouter = Router();

async function mapBooking(b: typeof bookingsTable.$inferSelect) {
  const [service] = await db.select({ title: servicesTable.title, category: servicesTable.category, imageUrl: servicesTable.imageUrl })
    .from(servicesTable).where(eq(servicesTable.id, b.serviceId));
  const [user] = await db.select({ name: usersTable.name, email: usersTable.email })
    .from(usersTable).where(eq(usersTable.id, b.userId));
  const [vendor] = await db.select({ name: usersTable.name })
    .from(usersTable).where(eq(usersTable.id, b.vendorId));

  return {
    id: b.id,
    serviceId: b.serviceId,
    serviceName: service?.title ?? "Unknown Service",
    serviceCategory: service?.category ?? "unknown",
    serviceImageUrl: service?.imageUrl ?? null,
    userId: b.userId,
    userName: user?.name ?? "Unknown User",
    userEmail: user?.email ?? "",
    vendorId: b.vendorId,
    vendorName: vendor?.name ?? "Unknown Vendor",
    startDate: b.startDate,
    endDate: b.endDate,
    quantity: b.quantity,
    totalAmount: parseFloat(b.totalAmount),
    status: b.status,
    paymentStatus: b.paymentStatus,
    notes: b.notes ?? null,
    createdAt: b.createdAt.toISOString(),
  };
}

router.get("/bookings", requireAuth, async (req, res): Promise<void> => {
  const params = ListBookingsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { status } = params.data;
  const conditions = [];

  if (req.user!.role === "user") {
    conditions.push(eq(bookingsTable.userId, req.user!.userId));
  } else if (req.user!.role === "vendor") {
    conditions.push(eq(bookingsTable.vendorId, req.user!.userId));
  }

  if (status) conditions.push(eq(bookingsTable.status, status));

  const bookings = await db.select().from(bookingsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${bookingsTable.createdAt} DESC`);

  const mapped = await Promise.all(bookings.map(mapBooking));
  res.json(mapped);
});

router.post("/bookings", requireAuth, requireRole("user"), async (req, res): Promise<void> => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, parsed.data.serviceId));
  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }
  if (service.status !== "approved") {
    res.status(400).json({ error: "Service not available" });
    return;
  }

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const quantity = parsed.data.quantity ?? 1;
  const totalAmount = parseFloat(service.price) * quantity * days;

  const [booking] = await db.insert(bookingsTable).values({
    serviceId: parsed.data.serviceId,
    userId: req.user!.userId,
    vendorId: service.vendorId,
    startDate: parsed.data.startDate,
    endDate: parsed.data.endDate,
    quantity,
    totalAmount: String(totalAmount),
    notes: parsed.data.notes ?? null,
    status: "pending",
    paymentStatus: "unpaid",
  }).returning();

  await db.update(servicesTable)
    .set({ bookingCount: service.bookingCount + 1 })
    .where(eq(servicesTable.id, service.id));

  const mapped = await mapBooking(booking);
  res.status(201).json(mapped);
});

router.get("/bookings/:bookingId", requireAuth, async (req, res): Promise<void> => {
  const bookingId = Array.isArray(req.params.bookingId) ? req.params.bookingId[0] : req.params.bookingId;
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (
    req.user!.role === "user" && booking.userId !== req.user!.userId ||
    req.user!.role === "vendor" && booking.vendorId !== req.user!.userId
  ) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  res.json(await mapBooking(booking));
});

router.put("/bookings/:bookingId/status", requireAuth, async (req, res): Promise<void> => {
  const bookingId = Array.isArray(req.params.bookingId) ? req.params.bookingId[0] : req.params.bookingId;
  const parsed = UpdateBookingStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (req.user!.role === "vendor" && booking.vendorId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (req.user!.role === "user" && booking.userId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db.update(bookingsTable)
    .set({ status: parsed.data.status })
    .where(eq(bookingsTable.id, bookingId))
    .returning();

  res.json(await mapBooking(updated));
});

export default router;
