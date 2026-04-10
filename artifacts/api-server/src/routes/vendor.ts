import { Router, type IRouter } from "express";
import { db, servicesTable, bookingsTable, paymentsTable, usersTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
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
    serviceName: service?.title ?? "Unknown",
    serviceCategory: service?.category ?? "unknown",
    serviceImageUrl: service?.imageUrl ?? null,
    userId: b.userId,
    userName: user?.name ?? "Unknown",
    userEmail: user?.email ?? "",
    vendorId: b.vendorId,
    vendorName: vendor?.name ?? "Unknown",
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

router.get("/vendor/services", requireAuth, requireRole("vendor"), async (req, res): Promise<void> => {
  const services = await db.select().from(servicesTable)
    .where(eq(servicesTable.vendorId, req.user!.userId))
    .orderBy(sql`${servicesTable.createdAt} DESC`);

  const [vendor] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.userId));
  res.json(services.map(s => mapService(s, vendor?.name ?? "Unknown Vendor")));
});

router.get("/vendor/bookings", requireAuth, requireRole("vendor"), async (req, res): Promise<void> => {
  const bookings = await db.select().from(bookingsTable)
    .where(eq(bookingsTable.vendorId, req.user!.userId))
    .orderBy(sql`${bookingsTable.createdAt} DESC`);

  const mapped = await Promise.all(bookings.map(mapBooking));
  res.json(mapped);
});

router.get("/vendor/dashboard", requireAuth, requireRole("vendor"), async (req, res): Promise<void> => {
  const vendorId = req.user!.userId;

  const [services, bookings, payments] = await Promise.all([
    db.select().from(servicesTable).where(eq(servicesTable.vendorId, vendorId)),
    db.select().from(bookingsTable).where(eq(bookingsTable.vendorId, vendorId)),
    db.select().from(paymentsTable)
      .where(sql`${paymentsTable.bookingId} IN (SELECT id FROM bookings WHERE vendor_id = ${vendorId})`),
  ]);

  const activeServices = services.filter(s => s.status === "approved").length;
  const pendingBookings = bookings.filter(b => b.status === "pending").length;
  const confirmedBookings = bookings.filter(b => b.status === "confirmed").length;
  const completedBookings = bookings.filter(b => b.status === "completed").length;
  const totalRevenue = payments.filter(p => p.status === "completed").reduce((sum, p) => sum + parseFloat(p.amount), 0);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyRevenue = payments.filter(p => p.status === "completed" && p.createdAt >= monthStart)
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const recentBookingsRaw = bookings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 5);
  const recentBookings = await Promise.all(recentBookingsRaw.map(mapBooking));

  res.json({
    totalServices: services.length,
    activeServices,
    totalBookings: bookings.length,
    pendingBookings,
    confirmedBookings,
    completedBookings,
    totalRevenue,
    monthlyRevenue,
    recentBookings,
  });
});

export default router;
