import { Request, Response } from "express";
import ReportsService from "../services/ReportsService";
import { reportQuerySchema } from "../validators/report.schema";

const getDailyReport = async (req: Request, res: Response) => {
  const userId =
    req.user && typeof req.user === "object" ? req.user.id : undefined;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = reportQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const report = await ReportsService.getDailyReport(userId, parsed.data.date);
    return res.status(200).json(report);
  } catch (error) {
    console.error("Error generating daily report:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getMonthToDateReport = async (req: Request, res: Response) => {
  const userId =
    req.user && typeof req.user === "object" ? req.user.id : undefined;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = reportQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const report = await ReportsService.getMonthToDateReport(
      userId,
      parsed.data.date
    );
    return res.status(200).json(report);
  } catch (error) {
    console.error("Error generating month-to-date report:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getMonthlyReport = async (req: Request, res: Response) => {
  const userId =
    req.user && typeof req.user === "object" ? req.user.id : undefined;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = reportQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const report = await ReportsService.getMonthlyReport(
      userId,
      parsed.data.date
    );
    return res.status(200).json(report);
  } catch (error) {
    console.error("Error generating monthly report:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default { getDailyReport, getMonthToDateReport, getMonthlyReport };
