import { z } from "zod";
import { getToday, isRealDate } from "./reading.schema";

export const reportQuerySchema = z.object({
  date: z
    .string()
    .refine(isRealDate, {
      error: "Please provide a valid date (YYYY-MM-DD).",
    })
    .optional()
    .transform((d) => d ?? getToday()),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;
