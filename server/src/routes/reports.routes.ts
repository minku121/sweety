import { Router } from "express";
import ReportsController from "../controllers/ReportsController";
import { authMiddleWare } from "../middlewares/authMiddleWare";

const router = Router();

router.get("/daily", authMiddleWare, ReportsController.getDailyReport);
router.get("/mtd", authMiddleWare, ReportsController.getMonthToDateReport);
router.get("/monthly", authMiddleWare, ReportsController.getMonthlyReport);

export default router;
