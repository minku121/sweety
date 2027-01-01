import express from "express";
import prisma from "./config/db";

import router from "./routes/auth.routes";
import readingsRouter from "./routes/readings.routes";
import reportsRouter from "./routes/reports.routes";
import { connectRedis } from "./config/redis";
import { authMiddleWare } from "./middlewares/authMiddleWare";
import {
  startReminderScheduler,
  triggerReminderNow,
} from "./jobs/reminderJob";

const app = express();

app.use(express.json());

app.use("/", router);
app.use("/readings", readingsRouter);
app.use("/reports", reportsRouter);

app.post("/reminders/run", authMiddleWare, async (_req, res) => {
  try {
    const job = await triggerReminderNow();
    return res.status(202).json({
      message: "Daily reminder job queued.",
      jobId: job.id,
    });
  } catch (err) {
    console.error("Failed to queue reminder job:", err);
    return res.status(503).json({
      message: "Reminder queue is unavailable.",
    });
  }
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await prisma.$connect();

    await connectRedis().catch((err) => {
      console.error("Redis Error", err);
    });

    await startReminderScheduler().catch((err) => {
      console.error("BullMQ Reminder Error", err);
    });

    console.log("PostgreSQL Connected through Prisma");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};

startServer();
