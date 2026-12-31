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

function getToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

export const createReadingSchema = z.object({
  reading_date: z
    .string({ error: "Please select a valid date." })
    .refine(isRealDate, { error: "Please select a valid date.", abort: true })
    .refine((d) => d <= getToday(), { error: "Date cannot be in the future." }),

  slot: z.enum(READING_SLOTS, { error: "Please select a valid time slot." }),

  value: z
    .unknown()
    .refine(
      (v) => v !== undefined && v !== null && String(v).trim() !== "",
      { error: "Please enter a glucose value.", abort: true }
    )
    .transform((v) => {
      if (typeof v === "number") return v;
      if (typeof v === "string" && /^-?\d+$/.test(v.trim())) {
        return Number(v.trim());
      }
      return NaN;
    })
    .refine((n) => Number.isInteger(n) && n >= 40 && n <= 600, {
      error: "Value must be between 40 and 600 mg/dl.",
    }),
});

export type CreateReadingInput = z.infer<typeof createReadingSchema>;
