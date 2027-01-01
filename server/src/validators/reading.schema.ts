import { z } from "zod";

export const READING_SLOTS = [
  "MORNING_FASTING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
] as const;

export const SLOT_LABELS: Record<(typeof READING_SLOTS)[number], string> = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

export function getToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

const dateField = z
  .string({ error: "Please select a valid date." })
  .refine(isRealDate, { error: "Please select a valid date.", abort: true })
  .refine((d) => d <= getToday(), { error: "Date cannot be in the future." });

const slotField = z.enum(READING_SLOTS, {
  error: "Please select a valid time slot.",
});

const valueField = z
  .unknown()
  .refine((v) => v !== undefined && v !== null && String(v).trim() !== "", {
    error: "Please enter a glucose value.",
    abort: true,
  })
  .transform((v) => {
    if (typeof v === "number") return v;
    if (typeof v === "string" && /^-?\d+$/.test(v.trim())) {
      return Number(v.trim());
    }
    return NaN;
  })
  .refine((n) => Number.isInteger(n) && n >= 40 && n <= 600, {
    error: "Value must be between 40 and 600 mg/dl.",
  });

export const createReadingSchema = z.object({
  reading_date: dateField,
  slot: slotField,
  value: valueField,
});

export const updateReadingSchema = z
  .object({
    reading_date: dateField.optional(),
    slot: slotField.optional(),
    value: valueField.optional(),
  })
  .refine(
    (data) =>
      data.reading_date !== undefined ||
      data.slot !== undefined ||
      data.value !== undefined,
    { error: "Provide at least one field to update." }
  );

export const listReadingsQuerySchema = z
  .object({
    today: z.enum(["true", "false"]).optional(),
    date: z
      .string()
      .refine((v) => v === "today" || isRealDate(v), {
        error: "Please provide a valid date (YYYY-MM-DD).",
      })
      .optional(),
    from: z
      .string()
      .refine(isRealDate, {
        error: "Please provide a valid 'from' date (YYYY-MM-DD).",
      })
      .optional(),
    to: z
      .string()
      .refine(isRealDate, {
        error: "Please provide a valid 'to' date (YYYY-MM-DD).",
      })
      .optional(),
    page: z
      .string()
      .regex(/^\d+$/, { error: "Page must be a positive whole number." })
      .transform(Number)
      .refine((n) => n >= 1, {
        error: "Page must be a positive whole number.",
      })
      .optional()
      .transform((n) => n ?? 1),
    limit: z
      .string()
      .regex(/^\d+$/, {
        error: "Limit must be a whole number between 1 and 200.",
      })
      .transform(Number)
      .refine((n) => n >= 1 && n <= 200, {
        error: "Limit must be a whole number between 1 and 200.",
      })
      .optional()
      .transform((n) => n ?? 20),
  })
  .refine((q) => !(q.from && q.to && q.from > q.to), {
    error: "Start date cannot be after end date.",
  });

export type CreateReadingInput = z.infer<typeof createReadingSchema>;
export type UpdateReadingInput = z.infer<typeof updateReadingSchema>;
export type ListReadingsQuery = z.infer<typeof listReadingsQuerySchema>;
