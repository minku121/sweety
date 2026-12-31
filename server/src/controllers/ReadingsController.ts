import { Request, Response } from "express";
import ReadingsService from "../services/ReadingsService";
import { createReadingSchema } from "../validators/reading.schema";

const createReading = async (req: Request, res: Response) => {
  const userId =
    req.user && typeof req.user === "object" ? req.user.id : undefined;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = createReadingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const reading = await ReadingsService.createReading(userId, parsed.data);
    return res
      .status(201)
      .json({ message: "Reading added successfully.", reading });
  } catch (error) {
    const err = error as { status?: number; message?: string; code?: string };
    if (err.status && err.message) {
      return res.status(err.status).json({ message: err.message });
    }
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ message: "You already have a reading for this slot and date." });
    }
    console.error("Error creating reading:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default { createReading };
