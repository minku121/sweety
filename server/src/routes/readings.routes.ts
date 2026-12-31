import { Router } from "express";
import ReadingsController from "../controllers/ReadingsController";
import { authMiddleWare } from "../middlewares/authMiddleWare";

const router = Router();

router.post("/", authMiddleWare, ReadingsController.createReading);

export default router;

