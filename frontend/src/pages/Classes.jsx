import { useState } from 'react';
import { api } from '../api.js';
import { useClasses } from '../hooks.js';

export default function Classes() {
  const { classes, error, reload } = useClasses();
  const [name, setName] = useState('');
  const [section, setSection] = useState('');
  const [err, setErr] = useState('');

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/classes', { method: 'POST', body: { name, section } }); setName(''); setSection(''); reload(); }
    catch (e2) { setErr(e2.message); }
  };
  const remove = async (c) => {
    if (!confirm(`Delete ${c.name} ${c.section}? Its students and attendance records will be deleted too.`)) return;
    try { await api(`/classes/${c.id}`, { method: 'DELETE' }); reload(); } catch (e2) { setErr(e2.message); }
  };

  return (
    <>
      <header className="head"><h1>Classes</h1></header>
      <form className="bar" onSubmit={add}>
        <label>Class name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grade 10" required /></label>
        <label>Section<input value={section} onChange={(e) => setSection(e.target.value)} placeholder="e.g. A" /></label>
        <button className="btn">Add class</button>
      </form>
      {(err || error) && <p className="error">{err || error}</p>}
      <div className="panel scroll"><table>
        <thead><tr><th>Class</th><th>Section</th><th className="num">Students</th><th /></tr></thead>
        <tbody>
          {classes.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td>{c.section || '–'}</td><td className="num">{c.student_count}</td>
              <td className="num"><button className="link danger" onClick={() => remove(c)}>Delete</button></td></tr>
          ))}
          {classes.length === 0 && <tr><td colSpan="4" className="muted">No classes yet. Add your first class above.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
