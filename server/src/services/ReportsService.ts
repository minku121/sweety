import pool from "../config/db";

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'MORNING_FASTING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
  END
`;

async function getDailyReport(userId: string, date: string) {
  const result = await pool.query<{
    id: string;
    reading_date: string;
    slot: string;
    value: number;
  }>(
    `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL} ASC`,
    [userId, date]
  );

  const readings = result.rows;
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
}

async function getRangeReport(
  userId: string,
  report: "month-to-date" | "monthly",
  from: string,
  to: string
) {
  const result = await pool.query<{
    count: number;
    highest: number | null;
    lowest: number | null;
    average: number | null;
  }>(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value) AS highest,
       MIN(value) AS lowest,
       ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );

  const stats = result.rows[0];

  if (stats.count === 0) {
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

  return {
    report,
    from,
    to,
    count: stats.count,
    highest: stats.highest,
    lowest: stats.lowest,
    average: stats.average,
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
  return getRangeReport(userId, "month-to-date", from, date);
}

async function getMonthlyReport(userId: string, date: string) {
  const { from, to } = getPreviousMonthRange(date);
  return getRangeReport(userId, "monthly", from, to);
}

export default { getDailyReport, getMonthToDateReport, getMonthlyReport };
