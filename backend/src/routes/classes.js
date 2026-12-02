import { Router } from 'express';
import pool from '../db.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);

r.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.section, COUNT(s.id) AS student_count
     FROM classes c LEFT JOIN students s ON s.class_id = c.id
     GROUP BY c.id, c.name, c.section ORDER BY c.name, c.section`);
  res.json(rows);
});

r.post('/', async (req, res) => {
  const name = (req.body?.name || '').trim();
  const section = (req.body?.section || '').trim();
  if (!name) return res.status(400).json({ error: 'Enter a class name' });
  try {
    const [out] = await pool.query('INSERT INTO classes (name, section) VALUES (?, ?)', [name, section]);
    res.status(201).json({ id: out.insertId, name, section });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That class and section already exist' });
    throw e;
  }
});

r.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM classes WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

export default r;
