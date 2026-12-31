import { Request, Response } from "express";
import pool from "../config/db";

const getInfo = async (req: Request, res: Response) => {
  try {
    const userId =
      req.user && typeof req.user === "object" ? req.user.id : undefined;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await pool.query(
      `SELECT id, name, email, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default { getInfo };
