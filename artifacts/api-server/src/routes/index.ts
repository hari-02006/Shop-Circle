import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import servicesRouter from "./services.js";
import bookingsRouter from "./bookings.js";
import paymentsRouter from "./payments.js";
import vendorRouter from "./vendor.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(servicesRouter);
router.use(bookingsRouter);
router.use(paymentsRouter);
router.use(vendorRouter);
router.use(adminRouter);

export default router;
