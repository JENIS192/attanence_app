import { Router } from 'express';
import pool from '../db.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);

const dupMsg = 'That roll number is already used in this class';

r.get('/', async (req, res) => {
  const { class_id } = req.query;
  const [rows] = class_id
    ? await pool.query('SELECT * FROM students WHERE class_id = ? ORDER BY LENGTH(roll_no), roll_no', [class_id])
    : await pool.query('SELECT * FROM students ORDER BY class_id, LENGTH(roll_no), roll_no');
  res.json(rows);
});

r.post('/', async (req, res) => {
  const { class_id, roll_no, name, email } = req.body || {};
  if (!class_id || !roll_no?.trim() || !name?.trim())
    return res.status(400).json({ error: 'Class, roll number and name are required' });
  try {
    const [out] = await pool.query('INSERT INTO students (class_id, roll_no, name, email) VALUES (?, ?, ?, ?)',
      [class_id, roll_no.trim(), name.trim(), email?.trim() || null]);
    res.status(201).json({ id: out.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: dupMsg });
    throw e;
  }
});

r.put('/:id', async (req, res) => {
  const { roll_no, name, email } = req.body || {};
  if (!roll_no?.trim() || !name?.trim()) return res.status(400).json({ error: 'Roll number and name are required' });
  try {
    await pool.query('UPDATE students SET roll_no = ?, name = ?, email = ? WHERE id = ?',
      [roll_no.trim(), name.trim(), email?.trim() || null, req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: dupMsg });
    throw e;
  }
});

r.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

export default r;
