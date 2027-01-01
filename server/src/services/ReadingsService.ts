import { Prisma, reading_slot } from "@prisma/client";
import prisma from "../config/db";
import { clearUserReportsCache } from "../config/redis";
import {
  SLOT_LABELS,
  getToday,
  type CreateReadingInput,
  type ListReadingsQuery,
  type UpdateReadingInput,
} from "../validators/reading.schema";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function serializeReading(row: {
  id: string;
  user_id: string;
  reading_date: Date;
  slot: reading_slot;
  value: number;
  created_at: Date | null;
  updated_at: Date | null;
}) {
  return {
    ...row,
    reading_date: formatDateOnly(row.reading_date),
  };
}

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
  const existing = await prisma.readings.findMany({
    where: {
      user_id: userId,
      reading_date: toDateOnly(reading_date),
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { slot: true },
  });

  if (existing.length >= 4) {
    throw { status: 409, message: "You can add only 4 readings per day." };
  }

  if (existing.some((row) => row.slot === slot)) {
    throw { status: 409, message: duplicateMessage(slot) };
  }
}

async function listReadings(userId: string, query: ListReadingsQuery) {
  const where: Prisma.readingsWhereInput = { user_id: userId };

  if (query.today === "true" || query.date === "today") {
    where.reading_date = toDateOnly(getToday());
  } else if (query.date) {
    where.reading_date = toDateOnly(query.date);
  } else if (query.from || query.to) {
    where.reading_date = {
      ...(query.from ? { gte: toDateOnly(query.from) } : {}),
      ...(query.to ? { lte: toDateOnly(query.to) } : {}),
    };
  }

  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.readings.count({ where }),
    prisma.readings.findMany({
      where,
      orderBy: [{ reading_date: "desc" }, { slot: "asc" }],
      skip,
      take: limit,
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    readings: rows.map(serializeReading),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

async function createReading(userId: string, data: CreateReadingInput) {
  await checkDayRules(userId, data.reading_date, data.slot);

  const created = await prisma.readings.create({
    data: {
      user_id: userId,
      reading_date: toDateOnly(data.reading_date),
      slot: data.slot,
      value: data.value,
    },
  });

  await clearUserReportsCache(userId);
  return serializeReading(created);
}

async function updateReading(
  userId: string,
  readingId: string,
  data: UpdateReadingInput
) {
  if (!UUID_RE.test(readingId)) {
    throw { status: 404, message: "Reading not found." };
  }

  const current = await prisma.readings.findFirst({
    where: { id: readingId, user_id: userId },
  });

  if (!current) {
    throw { status: 404, message: "Reading not found." };
  }

  const currentDate = formatDateOnly(current.reading_date);
  const nextDate = data.reading_date ?? currentDate;
  const nextSlot = data.slot ?? current.slot;
  const nextValue = data.value ?? current.value;

  if (nextDate !== currentDate || nextSlot !== current.slot) {
    await checkDayRules(userId, nextDate, nextSlot, readingId);
  }

  const updated = await prisma.readings.update({
    where: { id: readingId },
    data: {
      reading_date: toDateOnly(nextDate),
      slot: nextSlot,
      value: nextValue,
      updated_at: new Date(),
    },
  });

  await clearUserReportsCache(userId);
  return serializeReading(updated);
}

async function deleteReading(userId: string, readingId: string) {
  if (!UUID_RE.test(readingId)) {
    throw { status: 404, message: "Reading not found." };
  }

  const deleted = await prisma.readings.deleteMany({
    where: { id: readingId, user_id: userId },
  });

  if (deleted.count === 0) {
    throw { status: 404, message: "Reading not found." };
  }

  await clearUserReportsCache(userId);
}

export default { listReadings, createReading, updateReading, deleteReading };
