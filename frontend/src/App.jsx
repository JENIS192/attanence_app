import { Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Mark from './pages/Mark.jsx';
import Reports from './pages/Reports.jsx';
import Classes from './pages/Classes.jsx';
import Students from './pages/Students.jsx';
import Teachers from './pages/Teachers.jsx';

function Shell() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="shell">
      <aside>
        <div className="brand">RollCall</div>
        <nav>
          <NavLink to="/" end>Today</NavLink>
          <NavLink to="/mark">Mark attendance</NavLink>
          <NavLink to="/reports">Reports</NavLink>
          <NavLink to="/classes">Classes</NavLink>
          <NavLink to="/students">Students</NavLink>
          {user.role === 'admin' && <NavLink to="/teachers">Teachers</NavLink>}
        </nav>
        <div className="who">
          <span>{user.name}</span>
          <button className="link" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="mark" element={<Mark />} />
        <Route path="reports" element={<Reports />} />
        <Route path="classes" element={<Classes />} />
        <Route path="students" element={<Students />} />
        <Route path="teachers" element={<Teachers />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
