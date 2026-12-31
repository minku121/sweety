import { Request, Response } from "express";
import prisma from "../config/db";

const getInfo = async (req: Request, res: Response) => {
  try {
    const userId =
      req.user && typeof req.user === "object" ? req.user.id : undefined;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
        updated_at: true,
      },
    });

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
