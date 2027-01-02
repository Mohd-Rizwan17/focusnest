import { Router } from "express";
import { globalLimiter } from "../middleware/rateLimit";
import authRoutes from "./auth.routes";
import joinRequestsRoutes from "./joinRequests.routes";
import roomsRoutes from "./rooms.routes";
import usersRoutes from "./users.routes";
import { logger } from "../utils/logger";

const router = Router();

router.get("/health", (req, res) => {
  logger.info(
    { ip: req.ip, forwarded: req.headers["x-forwarded-for"] },
    "proxy check",
  );
  res.json({ success: true, data: { status: "ok", time: Date.now() } });
});

router.use(globalLimiter);
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/rooms", roomsRoutes);
router.use("/join-requests", joinRequestsRoutes);

export default router;
