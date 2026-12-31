import pool from "../config/db";
import {
  SLOT_LABELS,
  type CreateReadingInput,
} from "../validators/reading.schema";

function duplicateMessage(slot: CreateReadingInput["slot"]) {
  const label = SLOT_LABELS[slot];
  const article = /^[aeiou]/i.test(label) ? "an" : "a";
  return `You already have ${article} ${label} reading for this date.`;
}

async function createReading(userId: string, data: CreateReadingInput) {
  const { reading_date, slot, value } = data;

  const existing = await pool.query<{ slot: string }>(
    "SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2",
    [userId, reading_date]
  );

  if (existing.rows.length >= 4) {
    throw { status: 409, message: "You can add only 4 readings per day." };
  }

  if (existing.rows.some((row) => row.slot === slot)) {
    throw { status: 409, message: duplicateMessage(slot) };
  }

  const result = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value, created_at, updated_at`,
    [userId, reading_date, slot, value]
  );

  return result.rows[0];
}

export default { createReading };
