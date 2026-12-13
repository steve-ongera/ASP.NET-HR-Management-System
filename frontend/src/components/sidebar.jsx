import { NavLink } from "react-router-dom";

export const links = [
  { to: "/", label: "Dashboard", icon: "bi-speedometer2" },
  { to: "/employees", label: "Employees", icon: "bi-people" },
  { to: "/attendance", label: "Attendance", icon: "bi-calendar-check" },
  { to: "/leave", label: "Leave requests", icon: "bi-airplane" },
  { to: "/payroll", label: "Payroll", icon: "bi-cash-stack" },
  { to: "/reports", label: "Reports", icon: "bi-bar-chart" },
];

export default function Sidebar({ open, onNavigate }) {
  return (
    <aside className={open ? "sidebar open" : "sidebar"}>
      <div className="brand"><i className="bi bi-briefcase-fill" /> HR &amp; Payroll</div>
      <nav>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end onClick={onNavigate}>
            <i className={`bi ${l.icon}`} /> {l.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
