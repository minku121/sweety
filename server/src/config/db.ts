import "dotenv/config";
import { Pool } from "pg";
import fs from "fs";
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // ssl:{
    //      ca: fs.readFileSync("./cert/ca.crt", "utf8"),
    // rejectUnauthorized: true,
    // },
});

pool.on("error", (error) => {
    console.error("Unexpected database error:", error);
});

export default pool;