import { NavLink } from "react-router-dom";
import { getUser, logout } from "../services/api.js";

export const groups = [
  { title: "Overview", links: [
    { to: "/", label: "Dashboard", icon: "bi-speedometer2" },
    { to: "/reports", label: "Reports", icon: "bi-bar-chart" },
  ] },
  { title: "People", links: [
    { to: "/employees", label: "Employees", icon: "bi-people" },
    { to: "/attendance", label: "Attendance", icon: "bi-calendar-check" },
    { to: "/leave", label: "Leave requests", icon: "bi-airplane" },
  ] },
  { title: "Finance", links: [{ to: "/payroll", label: "Payroll", icon: "bi-cash-stack" }] },
];

export default function Sidebar({ open, collapsed, onCollapse, onNavigate }) {
  const user = getUser();
  return (
    <aside className={`sidebar ${open ? "open" : ""} ${collapsed ? "collapsed" : ""}`}>
      <div className="brand">
        <span className="brand-mark"><i className="bi bi-briefcase-fill" /></span>
        <span className="label">HR &amp; Payroll</span>
        <button className="icon-btn collapse" onClick={onCollapse} aria-label="Collapse sidebar">
          <i className={`bi ${collapsed ? "bi-chevron-right" : "bi-chevron-left"}`} />
        </button>
      </div>

      <nav>
        {groups.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-title label">{group.title}</p>
            {group.links.map((l) => (
              <NavLink key={l.to} to={l.to} end title={l.label} onClick={onNavigate}>
                <i className={`bi ${l.icon}`} /> <span className="label">{l.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="user-card">
        <span className="avatar">{user.fullName[0]}</span>
        <span className="label"><strong>{user.fullName}</strong><small>{user.role}</small></span>
      </div>
      <button className="btn ghost logout" onClick={logout} title="Log out">
        <i className="bi bi-box-arrow-right" /> <span className="label">Log out</span>
      </button>
    </aside>
  );
}