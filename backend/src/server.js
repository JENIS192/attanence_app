import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pool from './db.js';
import authRoutes from './routes/auth.js';
import classRoutes from './routes/classes.js';
import studentRoutes from './routes/students.js';
import attendanceRoutes from './routes/attendance.js';
import reportRoutes from './routes/reports.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add it to backend/.env');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1); // behind nginx / ALB on AWS
app.use(helmet());
app.use(cors({ origin: (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean) }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true }); }
  catch { res.status(500).json({ ok: false }); }
});

app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ---- NEW: check the database connection before starting ----
try {
  const conn = await pool.getConnection();
  conn.release();
  console.log(`MySQL connected: ${process.env.DB_NAME} at ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}`);
} catch (e) {
  console.error(`MySQL connection failed: ${e.message}`);
  console.error('Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME in backend/.env, and run "npm run setup" if the database does not exist.');
  process.exit(1);
}
// ------------------------------------------------------------

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`Attendance API listening on port ${port}`));
