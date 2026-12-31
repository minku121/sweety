import prisma from "../config/db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const registerUser = async (
  username: string,
  email: string,
  password: string
) => {
  const existingUser = await prisma.users.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  return prisma.users.create({
    data: {
      name: username,
      email,
      password_hash: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
};

const loginUser = async (email: string, password: string) => {
  const user = await prisma.users.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    throw new Error("Invalid password");
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET!, {
    expiresIn: "1d",
  });

  return token;
};

export default { registerUser, loginUser };
