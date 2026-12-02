import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import bookingController from "./booking.controller";
import { USER_ROLE } from "../../types";
const router = Router();

router.post("/", authMiddleware(...USER_ROLE.all), bookingController.createBooking)
router.get("/", authMiddleware(...USER_ROLE.all), bookingController.getUserBookings)
router.patch("/:id/cancel", authMiddleware(...USER_ROLE.all), bookingController.cancelBooking)

export const bookingRoute = router;