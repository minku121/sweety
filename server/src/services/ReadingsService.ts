import pool from "../config/db";
import {
  SLOT_LABELS,
  getToday,
  type CreateReadingInput,
  type ListReadingsQuery,
  type UpdateReadingInput,
} from "../validators/reading.schema";

const READING_COLUMNS = `
  id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  slot, value, created_at, updated_at
`;

function duplicateMessage(slot: CreateReadingInput["slot"]) {
  const label = SLOT_LABELS[slot];
  const article = /^[aeiou]/i.test(label) ? "an" : "a";
  return `You already have ${article} ${label} reading for this date.`;
}

async function checkDayRules(
  userId: string,
  reading_date: string,
  slot: CreateReadingInput["slot"],
  excludeId?: string
) {
  const params: unknown[] = [userId, reading_date];
  let query = "SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2";

  if (excludeId) {
    params.push(excludeId);
    query += ` AND id <> $${params.length}`;
  }

  const existing = await pool.query<{ slot: string }>(query, params);

  if (existing.rows.length >= 4) {
    throw { status: 409, message: "You can add only 4 readings per day." };
  }

  if (existing.rows.some((row) => row.slot === slot)) {
    throw { status: 409, message: duplicateMessage(slot) };
  }
}

async function createReading(userId: string, data: CreateReadingInput) {
  await checkDayRules(userId, data.reading_date, data.slot);

  const result = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_COLUMNS}`,
    [userId, data.reading_date, data.slot, data.value]
  );

  return result.rows[0];
}

async function updateReading(
  userId: string,
  readingId: string,
  data: UpdateReadingInput
) {
  let currentResult;
  try {
    currentResult = await pool.query(
      `SELECT ${READING_COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`,
      [readingId, userId]
    );
  } catch (err) {
    if ((err as { code?: string }).code === "22P02") {
      throw { status: 404, message: "Reading not found." };
    }
    throw err;
  }

  const current = currentResult.rows[0];
  if (!current) {
    throw { status: 404, message: "Reading not found." };
  }

  const nextDate = data.reading_date ?? current.reading_date;
  const nextSlot = data.slot ?? current.slot;
  const nextValue = data.value ?? current.value;

  if (nextDate !== current.reading_date || nextSlot !== current.slot) {
    await checkDayRules(userId, nextDate, nextSlot, readingId);
  }

  const result = await pool.query(
    `UPDATE readings
     SET reading_date = $1, slot = $2, value = $3, updated_at = CURRENT_TIMESTAMP
     WHERE id = $4 AND user_id = $5
     RETURNING ${READING_COLUMNS}`,
    [nextDate, nextSlot, nextValue, readingId, userId]
  );

  return result.rows[0];
}

async function deleteReading(userId: string, readingId: string) {
  let result;
  try {
    result = await pool.query(
      "DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id",
      [readingId, userId]
    );
  } catch (err) {
    if ((err as { code?: string }).code === "22P02") {
      throw { status: 404, message: "Reading not found." };
    }
    throw err;
  }

  if (result.rowCount === 0) {
    throw { status: 404, message: "Reading not found." };
  }
}

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'MORNING_FASTING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
  END
`;

async function listReadings(userId: string, query: ListReadingsQuery) {
  const conditions = ["user_id = $1"];
  const params: unknown[] = [userId];

  if (query.today === "true" || query.date === "today") {
    params.push(getToday());
    conditions.push(`reading_date = $${params.length}`);
  } else if (query.date) {
    params.push(query.date);
    conditions.push(`reading_date = $${params.length}`);
  } else {
    if (query.from) {
      params.push(query.from);
      conditions.push(`reading_date >= $${params.length}`);
    }
    if (query.to) {
      params.push(query.to);
      conditions.push(`reading_date <= $${params.length}`);
    }
  }

  const result = await pool.query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE ${conditions.join(" AND ")}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC`,
    params
  );

  return result.rows;
}

export default { listReadings, createReading, updateReading, deleteReading };
