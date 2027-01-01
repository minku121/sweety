import { reading_slot } from "@prisma/client";
import prisma from "../config/db";
import redis from "../config/redis";

const REPORT_TTL_SECONDS = 300; // 5 minutes

async function withReportCache<T>(
  key: string,
  loader: () => Promise<T>
): Promise<T> {
  if (redis.isReady) {
    try {
      const cached = await redis.get(key);
      if (cached) {
        return JSON.parse(cached) as T;
      }
    } catch (err) {
      console.error("Redis read error:", err);
    }
  }

  const fresh = await loader();

  if (redis.isReady) {
    try {
      await redis.set(key, JSON.stringify(fresh), { EX: REPORT_TTL_SECONDS });
    } catch (err) {
      console.error("Redis write error:", err);
    }
  }

  return fresh;
}

const SLOT_ORDER: Record<reading_slot, number> = {
  MORNING_FASTING: 1,
  AFTER_BREAKFAST: 2,
  AFTER_LUNCH: 3,
  AFTER_DINNER: 4,
};

function toDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function getDailyReport(userId: string, date: string) {
  return withReportCache(`reports:${userId}:daily:${date}`, async () => {
    const rows = await prisma.readings.findMany({
      where: {
        user_id: userId,
        reading_date: toDateOnly(date),
      },
      select: {
        id: true,
        reading_date: true,
        slot: true,
        value: true,
      },
    });

    rows.sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);

    const readings = rows.map((r) => ({
      ...r,
      reading_date: formatDateOnly(r.reading_date),
    }));

    const count = readings.length;

    if (count === 0) {
      return {
        report: "daily",
        from: date,
        to: date,
        count: 0,
        highest: null,
        lowest: null,
        average: null,
        readings: [],
        message: "No readings found for this date.",
      };
    }

    const values = readings.map((r) => r.value);
    const highest = Math.max(...values);
    const lowest = Math.min(...values);
    const sum = values.reduce((acc, v) => acc + v, 0);
    const average = Math.round((sum / count) * 10) / 10;

    return {
      report: "daily",
      from: date,
      to: date,
      count,
      highest,
      lowest,
      average,
      readings,
    };
  });
}

async function getRangeReport(
  userId: string,
  report: "month-to-date" | "monthly",
  from: string,
  to: string
) {
  const stats = await prisma.readings.aggregate({
    where: {
      user_id: userId,
      reading_date: {
        gte: toDateOnly(from),
        lte: toDateOnly(to),
      },
    },
    _count: { _all: true },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
  });

  const count = stats._count._all;

  if (count === 0) {
    return {
      report,
      from,
      to,
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      message: "No readings found for this period.",
    };
  }

  const average =
    stats._avg.value !== null ? Math.round(stats._avg.value * 10) / 10 : null;

  return {
    report,
    from,
    to,
    count,
    highest: stats._max.value,
    lowest: stats._min.value,
    average,
  };
}

function getPreviousMonthRange(date: string) {
  const [year, month] = date.split("-").map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(prevYear, prevMonth, 0).getDate();
  const mm = String(prevMonth).padStart(2, "0");

  return {
    from: `${prevYear}-${mm}-01`,
    to: `${prevYear}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

async function getMonthToDateReport(userId: string, date: string) {
  const from = `${date.slice(0, 7)}-01`;
  return withReportCache(`reports:${userId}:mtd:${date}`, () =>
    getRangeReport(userId, "month-to-date", from, date)
  );
}

async function getMonthlyReport(userId: string, date: string) {
  const { from, to } = getPreviousMonthRange(date);
  return withReportCache(`reports:${userId}:monthly:${date}`, () =>
    getRangeReport(userId, "monthly", from, to)
  );
}

export default { getDailyReport, getMonthToDateReport, getMonthlyReport };
