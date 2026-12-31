import { Request, Response } from "express";
import ReadingsService from "../services/ReadingsService";
import {
  createReadingSchema,
  listReadingsQuerySchema,
  updateReadingSchema,
} from "../validators/reading.schema";

function getUserId(req: Request): string | undefined {
  return req.user && typeof req.user === "object" ? req.user.id : undefined;
}

function handleError(res: Response, error: unknown, label: string) {
  const err = error as { status?: number; message?: string; code?: string };
  if (err.status && err.message) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.code === "23505" || err.code === "P2002") {
    return res
      .status(409)
      .json({ message: "You already have a reading for this slot and date." });
  }
  console.error(label, error);
  return res.status(500).json({ message: "Internal server error" });
}

const createReading = async (req: Request, res: Response) => {
  const userId = getUserId(req);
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
    return handleError(res, error, "Error creating reading:");
  }
};

const updateReading = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = updateReadingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const reading = await ReadingsService.updateReading(
      userId,
      String(req.params.id),
      parsed.data
    );
    return res
      .status(200)
      .json({ message: "Reading updated successfully.", reading });
  } catch (error) {
    return handleError(res, error, "Error updating reading:");
  }
};

const deleteReading = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    await ReadingsService.deleteReading(userId, String(req.params.id));
    return res.status(200).json({ message: "Reading deleted successfully." });
  } catch (error) {
    return handleError(res, error, "Error deleting reading:");
  }
};

const listReadings = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = listReadingsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  try {
    const readings = await ReadingsService.listReadings(userId, parsed.data);
    return res.status(200).json({ readings });
  } catch (error) {
    return handleError(res, error, "Error fetching readings:");
  }
};

export default { listReadings, createReading, updateReading, deleteReading };
