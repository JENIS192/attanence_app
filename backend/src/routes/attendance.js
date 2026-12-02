import { Router } from 'express';
import pool from '../db.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ['present', 'late', 'absent'];

// One class on one day: every student, with their saved status (or null if not yet marked)
r.get('/', async (req, res) => {
  const { class_id, date } = req.query;
  if (!class_id || !DATE.test(date || '')) return res.status(400).json({ error: 'Choose a class and a date' });
  const [rows] = await pool.query(
    `SELECT s.id AS student_id, s.roll_no, s.name, a.status
     FROM students s LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
     WHERE s.class_id = ? ORDER BY LENGTH(s.roll_no), s.roll_no`, [date, class_id]);
  res.json(rows);
});

// Save the whole register for a day (insert or update)
r.post('/', async (req, res) => {
  const { class_id, date, records } = req.body || {};
  if (!class_id || !DATE.test(date || '') || !Array.isArray(records))
    return res.status(400).json({ error: 'Class, date and records are required' });
  const [members] = await pool.query('SELECT id FROM students WHERE class_id = ?', [class_id]);
  const allowed = new Set(members.map((m) => m.id));
  const values = records
    .filter((x) => allowed.has(x.student_id) && STATUSES.includes(x.status))
    .map((x) => [x.student_id, class_id, date, x.status, req.user.id]);
  if (!values.length) return res.status(400).json({ error: 'There are no students to save in this class' });
  await pool.query(
    `INSERT INTO attendance (student_id, class_id, date, status, marked_by) VALUES ?
     ON DUPLICATE KEY UPDATE status = VALUES(status), class_id = VALUES(class_id), marked_by = VALUES(marked_by)`,
    [values]);
  res.json({ saved: values.length });
});

export default r;
