import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Teachers() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'teacher' });
  const [err, setErr] = useState('');
  const load = () => api('/auth/users').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { if (user.role === 'admin') load(); }, []);
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/auth/users', { method: 'POST', body: f }); setF({ name: '', email: '', password: '', role: 'teacher' }); load(); }
    catch (e2) { setErr(e2.message); }
  };
  const remove = async (u) => {
    if (!confirm(`Delete the account for ${u.name}?`)) return;
    try { await api(`/auth/users/${u.id}`, { method: 'DELETE' }); load(); } catch (e2) { setErr(e2.message); }
  };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <header className="head"><h1>Teachers</h1></header>
      <form className="bar" onSubmit={add}>
        <label>Name<input value={f.name} onChange={on('name')} required /></label>
        <label>Email<input type="email" value={f.email} onChange={on('email')} required /></label>
        <label>Password (8+ characters)<input type="password" value={f.password} onChange={on('password')} minLength={8} required /></label>
        <label>Role<select value={f.role} onChange={on('role')}><option value="teacher">Teacher</option><option value="admin">Admin</option></select></label>
        <button className="btn">Add account</button>
      </form>
      {err && <p className="error">{err}</p>}
      <div className="panel scroll"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
        <tbody>{list.map((u) => (
          <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role === 'admin' ? 'Admin' : 'Teacher'}</td>
            <td className="num">{u.id !== user.id && <button className="link danger" onClick={() => remove(u)}>Delete</button>}</td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
