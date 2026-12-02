import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, today, className } from '../api.js';
import { useClasses } from '../hooks.js';

const LABEL = { present: 'Present', late: 'Late', absent: 'Absent' };

export default function Mark() {
  const { classes, error: classErr } = useClasses();
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(today());
  const [rows, setRows] = useState([]);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (classes.length && !classId) setClassId(String(classes[0].id)); }, [classes]);

  useEffect(() => {
    if (!classId) return;
    setMsg(''); setErr('');
    api(`/attendance?class_id=${classId}&date=${date}`)
      .then((r) => { setSaved(r.some((x) => x.status)); setRows(r.map((x) => ({ ...x, status: x.status || 'present' }))); })
      .catch((e) => setErr(e.message));
  }, [classId, date]);

  const set = (id, status) => { setMsg(''); setRows((r) => r.map((x) => (x.student_id === id ? { ...x, status } : x))); };
  const setAll = (status) => { setMsg(''); setRows((r) => r.map((x) => ({ ...x, status }))); };
  const count = (s) => rows.filter((x) => x.status === s).length;

  const save = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const out = await api('/attendance', { method: 'POST', body: {
        class_id: Number(classId), date, records: rows.map((x) => ({ student_id: x.student_id, status: x.status })),
      } });
      setSaved(true); setMsg(`Saved attendance for ${out.saved} students`);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (classErr) return <p className="error">{classErr}</p>;
  if (classes.length === 0) return <><h1>Mark attendance</h1><p className="muted">Add a class and its students first. <Link to="/classes">Add a class</Link></p></>;

  return (
    <>
      <header className="head"><h1>Mark attendance</h1></header>
      <div className="bar">
        <label>Class<select value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => <option key={c.id} value={c.id}>{className(c)}</option>)}</select></label>
        <label>Date<input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
        <div className="actions"><button className="btn ghost" onClick={() => setAll('present')}>All present</button>
          <button className="btn ghost" onClick={() => setAll('absent')}>All absent</button></div>
      </div>

      {rows.length === 0 ? (
        <p className="muted">This class has no students yet. <Link to="/students">Add students</Link></p>
      ) : (
        <>
          {saved && !msg && <p className="note">A register was already saved for this day. Saving again updates it.</p>}
          <ul className="register">
            {rows.map((r) => (
              <li key={r.student_id} className={r.status}>
                <span className="roll">{r.roll_no}</span>
                <span className="nm">{r.name}</span>
                <div className="seg" role="group" aria-label={`Attendance for ${r.name}`}>
                  {Object.keys(LABEL).map((s) => (
                    <button key={s} type="button" className={`${s} ${r.status === s ? 'on' : ''}`}
                      aria-pressed={r.status === s} onClick={() => set(r.student_id, s)}>{LABEL[s]}</button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="savebar">
            <span>{count('present')} present · {count('late')} late · {count('absent')} absent</span>
            <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save attendance'}</button>
          </div>
        </>
      )}
      {msg && <p className="ok" role="status">{msg}</p>}
      {err && <p className="error" role="alert">{err}</p>}
    </>
  );
}
