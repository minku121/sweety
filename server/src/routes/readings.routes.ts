import { Router } from "express";
import ReadingsController from "../controllers/ReadingsController";
import { authMiddleWare } from "../middlewares/authMiddleWare";

const router = Router();

router.get("/", authMiddleWare, ReadingsController.listReadings);
router.post("/", authMiddleWare, ReadingsController.createReading);
router.put("/:id", authMiddleWare, ReadingsController.updateReading);
router.delete("/:id", authMiddleWare, ReadingsController.deleteReading);

export default router;

