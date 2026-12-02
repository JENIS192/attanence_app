import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, today } from '../api.js';

const Stat = ({ label, value }) => (
  <div className="stat"><b>{value}</b><span>{label}</span></div>
);

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api(`/reports/summary?today=${today()}`).then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!d) return <p className="muted">Loading…</p>;
  const rate = d.today.total ? Math.round((100 * (d.today.present + d.today.late)) / d.today.total) : null;

  return (
    <>
      <header className="head"><h1>Today</h1><Link className="btn" to="/mark">Mark attendance</Link></header>
      <div className="stats">
        <Stat label="Classes" value={d.classes} />
        <Stat label="Students" value={d.students} />
        <Stat label="Marked today" value={d.today.total} />
        <Stat label="Attending today" value={rate === null ? '–' : `${rate}%`} />
      </div>
      <section className="panel">
        <h2>Below {d.threshold}% in the last 30 days</h2>
        {d.low.length === 0 ? (
          <p className="muted">No students are below {d.threshold}%. Attendance data appears here once registers are saved.</p>
        ) : (
          <div className="scroll"><table>
            <thead><tr><th>Roll no</th><th>Name</th><th>Class</th><th className="num">Attendance</th></tr></thead>
            <tbody>{d.low.map((s) => (
              <tr key={s.id}><td>{s.roll_no}</td><td>{s.name}</td><td>{s.class_name}{s.section ? ` – ${s.section}` : ''}</td>
                <td className="num bad">{s.pct}%</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
