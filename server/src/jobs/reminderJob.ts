import "dotenv/config";
import { Queue, Worker, type ConnectionOptions } from "bullmq";
import prisma from "../config/db";
import { sendReminderEmail } from "../config/mailer";
import {
  READING_SLOTS,
  SLOT_LABELS,
  getToday,
} from "../validators/reading.schema";

export const REMINDER_QUEUE_NAME = "daily-reminders";
const REMINDER_SCHEDULER_ID = "daily-reminder-schedule";
const REMINDER_CRON = process.env.REMINDER_CRON?.trim() || "0 20 * * *";

function buildBullConnection(): ConnectionOptions | null {
  const rawUrl = process.env.REDIS_URL?.trim();
  if (!rawUrl) return null;

  const parsed = new URL(rawUrl);
  const isTls = parsed.protocol === "rediss:";

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    tls: isTls ? { servername: parsed.hostname } : undefined,
    maxRetriesPerRequest: null,
  };
}

let reminderQueue: Queue | null = null;
let reminderWorker: Worker | null = null;

async function processDailyReminders() {
  const today = getToday();
  const todayDate = new Date(`${today}T00:00:00.000Z`);

  const users = await prisma.users.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      readings: {
        where: { reading_date: todayDate },
        select: { slot: true },
      },
    },
  });

  let reminded = 0;
  let emailed = 0;

  for (const user of users) {
    const count = user.readings.length;
    if (count >= 4) continue;

    reminded += 1;
    const loggedSlots = new Set(user.readings.map((r) => r.slot));
    const missingSlots = READING_SLOTS.filter(
      (slot) => !loggedSlots.has(slot)
    ).map((slot) => SLOT_LABELS[slot]);

    console.log(
      `[Reminder] ${user.email} has ${count}/4 readings on ${today} (missing: ${missingSlots.join(", ")})`
    );

    try {
      const result = await sendReminderEmail({
        to: user.email,
        name: user.name,
        date: today,
        count,
        missingSlots,
      });
      if (result.sent) {
        emailed += 1;
        console.log(`[Reminder] Email sent to ${user.email}`);
      }
    } catch (err) {
      console.error(`[Reminder] Failed to email ${user.email}:`, err);
    }
  }

  return {
    date: today,
    checkedUsers: users.length,
    reminded,
    emailed,
  };
}

export async function startReminderScheduler() {
  const connection = buildBullConnection();
  if (!connection) {
    console.log("REDIS_URL not set — skipping BullMQ reminder scheduler");
    return;
  }

  reminderQueue = new Queue(REMINDER_QUEUE_NAME, { connection });

  reminderWorker = new Worker(
    REMINDER_QUEUE_NAME,
    async (job) => {
      console.log(`[Reminder] Running job ${job.id} (${job.name})`);
      const summary = await processDailyReminders();
      console.log("[Reminder] Finished:", summary);
      return summary;
    },
    { connection }
  );

  reminderWorker.on("failed", (job, err) => {
    console.error(`[Reminder] Job ${job?.id} failed:`, err.message);
  });

  reminderWorker.on("error", (err) => {
    console.error("[Reminder] Worker error:", err.message);
  });

  reminderQueue.on("error", (err) => {
    console.error("[Reminder] Queue error:", err.message);
  });

  await reminderQueue.upsertJobScheduler(
    REMINDER_SCHEDULER_ID,
    { pattern: REMINDER_CRON },
    { name: "send-daily-reminders" }
  );

  console.log(
    `BullMQ reminder scheduler started (cron: "${REMINDER_CRON}")`
  );
}

export async function triggerReminderNow() {
  if (!reminderQueue) {
    throw new Error("Reminder queue is not initialized");
  }
  return reminderQueue.add("send-daily-reminders-manual", {}, { removeOnComplete: true });
}
