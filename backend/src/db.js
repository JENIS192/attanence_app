import 'dotenv/config';
import mysql from 'mysql2/promise';

export default mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // DATE columns come back as 'YYYY-MM-DD'
  charset: 'utf8mb4_unicode_ci',
});
