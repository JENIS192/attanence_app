import { Router } from 'express';
import pool from '../db.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const threshold = () => Number(process.env.LOW_ATTENDANCE_THRESHOLD) || 75;
const isoToday = () => new Date().toISOString().slice(0, 10);

async function classReport(classId, from, to) {
  const [rows] = await pool.query(
    `SELECT s.id, s.roll_no, s.name,
       CAST(COALESCE(SUM(a.status = 'present'), 0) AS UNSIGNED) AS present,
       CAST(COALESCE(SUM(a.status = 'late'), 0) AS UNSIGNED) AS late,
       CAST(COALESCE(SUM(a.status = 'absent'), 0) AS UNSIGNED) AS absent,
       COUNT(a.id) AS total,
       ROUND(100 * SUM(a.status IN ('present','late')) / NULLIF(COUNT(a.id), 0), 1) AS pct
     FROM students s
     LEFT JOIN attendance a ON a.student_id = s.id AND a.date BETWEEN ? AND ?
     WHERE s.class_id = ?
     GROUP BY s.id, s.roll_no, s.name ORDER BY LENGTH(s.roll_no), s.roll_no`, [from, to, classId]);
  return rows.map((x) => ({ ...x, pct: x.pct === null ? null : Number(x.pct) }));
}

r.get('/summary', async (req, res) => {
  const today = DATE.test(req.query.today || '') ? req.query.today : isoToday();
  const [[c]] = await pool.query('SELECT COUNT(*) AS n FROM classes');
  const [[s]] = await pool.query('SELECT COUNT(*) AS n FROM students');
  const [t] = await pool.query('SELECT status, COUNT(*) AS n FROM attendance WHERE date = ? GROUP BY status', [today]);
  const by = Object.fromEntries(t.map((x) => [x.status, x.n]));
  const [low] = await pool.query(
    `SELECT s.id, s.roll_no, s.name, c.name AS class_name, c.section,
       ROUND(100 * SUM(a.status IN ('present','late')) / COUNT(*), 1) AS pct
     FROM attendance a JOIN students s ON s.id = a.student_id JOIN classes c ON c.id = s.class_id
     WHERE a.date BETWEEN DATE_SUB(?, INTERVAL 30 DAY) AND ?
     GROUP BY s.id, s.roll_no, s.name, c.name, c.section
     HAVING pct < ? ORDER BY pct LIMIT 10`, [today, today, threshold()]);
  res.json({
    classes: c.n, students: s.n, threshold: threshold(),
    today: { present: by.present || 0, late: by.late || 0, absent: by.absent || 0,
             total: (by.present || 0) + (by.late || 0) + (by.absent || 0) },
    low: low.map((x) => ({ ...x, pct: Number(x.pct) })),
  });
});

function range(req, res) {
  const { from, to } = req.query;
  if (!DATE.test(from || '') || !DATE.test(to || '')) {
    res.status(400).json({ error: 'Choose a start and end date' });
    return null;
  }
  return [from, to];
}

r.get('/class/:id', async (req, res) => {
  const d = range(req, res); if (!d) return;
  res.json({ threshold: threshold(), rows: await classReport(req.params.id, ...d) });
});

r.get('/class/:id/csv', async (req, res) => {
  const d = range(req, res); if (!d) return;
  const rows = await classReport(req.params.id, ...d);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Roll no', 'Name', 'Present', 'Late', 'Absent', 'Days marked', 'Attendance %'].join(',')]
    .concat(rows.map((x) => [x.roll_no, x.name, x.present, x.late, x.absent, x.total, x.pct ?? ''].map(esc).join(',')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.send(lines.join('\n'));
});

export default r;
