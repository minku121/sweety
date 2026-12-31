import express from "express";
import prisma from "./config/db";

import router from "./routes/auth.routes";
import readingsRouter from "./routes/readings.routes";
import reportsRouter from "./routes/reports.routes";

const app = express();

app.use(express.json());

app.use("/", router);
app.use("/readings", readingsRouter);
app.use("/reports", reportsRouter);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await prisma.$connect();

    console.log("PostgreSQL connected successfully via Prisma");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};

startServer();
