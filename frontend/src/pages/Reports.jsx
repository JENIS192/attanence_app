import { useEffect, useState } from 'react';
import { api, download, today, daysAgo, className } from '../api.js';
import { useClasses } from '../hooks.js';

export default function Reports() {
  const { classes } = useClasses();
  const [classId, setClassId] = useState('');
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { if (classes.length && !classId) setClassId(String(classes[0].id)); }, [classes]);
  useEffect(() => {
    if (!classId) return;
    setErr('');
    api(`/reports/class/${classId}?from=${from}&to=${to}`).then(setData).catch((e) => setErr(e.message));
  }, [classId, from, to]);

  const csv = async () => {
    try { await download(`/reports/class/${classId}/csv?from=${from}&to=${to}`, `attendance-${from}-to-${to}.csv`); }
    catch (e) { setErr(e.message); }
  };

  return (
    <>
      <header className="head"><h1>Reports</h1><button className="btn ghost" onClick={csv} disabled={!data?.rows.length}>Download CSV</button></header>
      <div className="bar">
        <label>Class<select value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => <option key={c.id} value={c.id}>{className(c)}</option>)}</select></label>
        <label>From<input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {err && <p className="error">{err}</p>}
      {data && (data.rows.length === 0 ? <p className="muted">This class has no students yet.</p> : (
        <div className="panel scroll"><table>
          <thead><tr><th>Roll no</th><th>Name</th><th className="num">Present</th><th className="num">Late</th><th className="num">Absent</th><th>Attendance</th></tr></thead>
          <tbody>{data.rows.map((s) => (
            <tr key={s.id}>
              <td>{s.roll_no}</td><td>{s.name}</td>
              <td className="num">{s.present}</td><td className="num">{s.late}</td><td className="num">{s.absent}</td>
              <td>{s.pct === null ? <span className="muted">No days marked</span> : (
                <div className="meter"><i className={s.pct < data.threshold ? 'low' : ''} style={{ width: `${s.pct}%` }} />
                  <b className={s.pct < data.threshold ? 'bad' : ''}>{s.pct}%</b></div>)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ))}
    </>
  );
}
