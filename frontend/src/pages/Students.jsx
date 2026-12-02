import { useEffect, useState } from 'react';
import { api, className } from '../api.js';
import { useClasses } from '../hooks.js';

export default function Students() {
  const { classes } = useClasses();
  const [classId, setClassId] = useState('');
  const [list, setList] = useState([]);
  const [f, setF] = useState({ roll_no: '', name: '', email: '' });
  const [err, setErr] = useState('');

  useEffect(() => { if (classes.length && !classId) setClassId(String(classes[0].id)); }, [classes]);
  const load = () => classId && api(`/students?class_id=${classId}`).then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [classId]);

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/students', { method: 'POST', body: { ...f, class_id: Number(classId) } }); setF({ roll_no: '', name: '', email: '' }); load(); }
    catch (e2) { setErr(e2.message); }
  };
  const remove = async (s) => {
    if (!confirm(`Delete ${s.name}? Their attendance records will be deleted too.`)) return;
    try { await api(`/students/${s.id}`, { method: 'DELETE' }); load(); } catch (e2) { setErr(e2.message); }
  };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (classes.length === 0) return <><h1>Students</h1><p className="muted">Add a class first, then add its students.</p></>;

  return (
    <>
      <header className="head"><h1>Students</h1></header>
      <div className="bar">
        <label>Class<select value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => <option key={c.id} value={c.id}>{className(c)}</option>)}</select></label>
      </div>
      <form className="bar" onSubmit={add}>
        <label>Roll no<input value={f.roll_no} onChange={on('roll_no')} required /></label>
        <label>Name<input value={f.name} onChange={on('name')} required /></label>
        <label>Email (optional)<input type="email" value={f.email} onChange={on('email')} /></label>
        <button className="btn">Add student</button>
      </form>
      {err && <p className="error">{err}</p>}
      <div className="panel scroll"><table>
        <thead><tr><th>Roll no</th><th>Name</th><th>Email</th><th /></tr></thead>
        <tbody>
          {list.map((s) => (
            <tr key={s.id}><td>{s.roll_no}</td><td>{s.name}</td><td>{s.email || '–'}</td>
              <td className="num"><button className="link danger" onClick={() => remove(s)}>Delete</button></td></tr>
          ))}
          {list.length === 0 && <tr><td colSpan="4" className="muted">No students in this class yet.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
