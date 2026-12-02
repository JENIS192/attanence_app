import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

const db = await mysql.createConnection({
  host: DB_HOST, port: Number(DB_PORT) || 3306, user: DB_USER, password: DB_PASSWORD, multipleStatements: true,
});
await db.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4`);
await db.query(`USE \`${DB_NAME}\``);
await db.query(fs.readFileSync(path.join(dir, '../db/schema.sql'), 'utf8'));

if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  const email = ADMIN_EMAIL.toLowerCase();
  const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (rows.length) console.log('Admin already exists:', email);
  else {
    await db.query('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [ADMIN_NAME || 'Admin', email, await bcrypt.hash(ADMIN_PASSWORD, 10), 'admin']);
    console.log('Admin created:', email);
  }
}
console.log('Database ready:', DB_NAME);
await db.end();
