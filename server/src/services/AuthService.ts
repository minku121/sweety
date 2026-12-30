import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const registerUser = async (
    username: string,
    email: string,
    password: string
) => {
    
    const existingUser = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );

    if (existingUser.rows.length > 0) {
        throw new Error("User already exists");
    }

    
    const hashedPassword = await bcrypt.hash(password, 10);

  
    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [username, email, hashedPassword]
    );

    return result.rows[0];
};

const loginUser = async (email: string, password: string) => {

  
    const result = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );

    const user = result.rows[0];

    if (!user) {
        throw new Error("User not found");
    }

    
    const isMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isMatch) {
        throw new Error("Invalid password");
    }

   
    const token = jwt.sign(
        { id: user.id },
        process.env.JWT_SECRET!,
        { expiresIn: "1d" }
    );

    return token;
};

export default { registerUser, loginUser };