import { Router } from "express";
import eventController from "./event.controller";
import authMiddleware from "../../middleware/auth.middleware";
const router = Router();

router.post("/", authMiddleware('organizer'), eventController.createEvent)
router.get("/", eventController.getAllEvents)
router.get("/:id", eventController.getSingleEventByID)
router.put("/:id",authMiddleware('organizer'), eventController.updateEvent)
router.delete("/:id",authMiddleware('organizer'), eventController.deleteEvent)

export const eventRoute = router;