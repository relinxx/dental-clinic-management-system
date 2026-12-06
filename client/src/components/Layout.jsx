import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { healthApi } from "../services/api.js";

export default function Layout() {
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then(() => active && setApiOnline(true))
      .catch(() => active && setApiOnline(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <nav className="main-nav" aria-label="Primary navigation">
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              Dashboard
            </NavLink>
            <NavLink to="/doctors" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              Doctors
            </NavLink>
            <NavLink to="/appointments" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              Appointments
            </NavLink>
          </nav>

          <div className="health-pill" title="Backend PostgreSQL Health Status">
            <span
              className={`health-dot ${
                apiOnline === true ? "online" : apiOnline === false ? "offline" : "checking"
              }`}
            />
            <span>
              {apiOnline === true ? "Database online" : apiOnline === false ? "API offline" : "Connecting"}
            </span>
          </div>
        </div>
      </header>

      <main className="page-container">
        <Outlet />
      </main>
    </div>
  );
}
