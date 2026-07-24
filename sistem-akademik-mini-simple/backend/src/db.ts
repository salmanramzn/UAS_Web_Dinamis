import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

// koneksi ke database, dipakai di seluruh server.ts
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "akademik_mini",
});
