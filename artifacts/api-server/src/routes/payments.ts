import { Router, type IRouter } from "express";
import { db, paymentsTable, bookingsTable, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { InitiatePaymentBody, ConfirmPaymentBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth.js";

const router: IRouter = Router();

function mapPayment(p: typeof paymentsTable.$inferSelect, userName: string) {
  return {
    id: p.id,
    bookingId: p.bookingId,
    userId: p.userId,
    userName,
    amount: parseFloat(p.amount),
    currency: p.currency,
    status: p.status,
    paymentMethod: p.paymentMethod,
    transactionId: p.transactionId ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

router.post("/payments/initiate", requireAuth, async (req, res): Promise<void> => {
  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, parsed.data.bookingId));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (booking.userId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [payment] = await db.insert(paymentsTable).values({
    bookingId: parsed.data.bookingId,
    userId: req.user!.userId,
    amount: booking.totalAmount,
    currency: "INR",
    status: "pending",
    paymentMethod: parsed.data.paymentMethod ?? "card",
  }).returning();

  res.json({
    paymentId: payment.id,
    bookingId: payment.bookingId,
    amount: parseFloat(payment.amount),
    currency: payment.currency,
    status: payment.status,
    mockClientSecret: `mock_secret_${payment.id.slice(0, 8)}`,
  });
});

router.post("/payments/confirm", requireAuth, async (req, res): Promise<void> => {
  const parsed = ConfirmPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, parsed.data.paymentId));
  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  const [updatedPayment] = await db.update(paymentsTable)
    .set({ status: "completed", transactionId: parsed.data.transactionId })
    .where(eq(paymentsTable.id, payment.id))
    .returning();

  await db.update(bookingsTable)
    .set({ paymentStatus: "paid", status: "confirmed" })
    .where(eq(bookingsTable.id, payment.bookingId));

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, payment.userId));
  res.json(mapPayment(updatedPayment, user?.name ?? "Unknown"));
});

router.get("/payments", requireAuth, async (req, res): Promise<void> => {
  let payments;
  if (req.user!.role === "admin") {
    payments = await db.select().from(paymentsTable).orderBy(sql`${paymentsTable.createdAt} DESC`);
  } else {
    payments = await db.select().from(paymentsTable)
      .where(eq(paymentsTable.userId, req.user!.userId))
      .orderBy(sql`${paymentsTable.createdAt} DESC`);
  }

  const userIds = [...new Set(payments.map(p => p.userId))];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
        .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${userIds.map(id => `'${id}'`).join(",")}]::uuid[]`)})`)
    : [];
  const userMap = Object.fromEntries(users.map(u => [u.id, u.name]));

  res.json(payments.map(p => mapPayment(p, userMap[p.userId] ?? "Unknown")));
});

export default router;
