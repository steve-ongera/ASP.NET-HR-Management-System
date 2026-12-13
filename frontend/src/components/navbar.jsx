import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { groups } from "./sidebar.jsx";
import { employeeApi, getUser, leaveApi, logout } from "../services/api.js";

// Quote each cell and stop spreadsheet apps reading text as a formula
const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;

async function exportEmployees() {
  try {
    const rows = await employeeApi.list();
    const keys = ["fullName", "email", "department", "position", "basicSalary", "hireDate"];
    const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((line) => line.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "employees.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (e) {
    window.alert(e.message);
  }
}

function UserMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const user = getUser();

  // Close on a click outside the menu or on Esc
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={ref}>
      <button className="user-trigger" onClick={() => setOpen(!open)} aria-expanded={open}
        aria-label={`Account menu for ${user.fullName}`}>
        <span className="avatar">{user.fullName[0]}</span>
        <span className="user-text"><strong>{user.fullName}</strong><small>{user.role}</small></span>
        <i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`} />
      </button>
      {open && (
        <div className="dropdown">
          <div className="dropdown-head">
            <strong>{user.fullName}</strong>
            <small>Signed in as {user.role}</small>
          </div>
          <button onClick={logout}><i className="bi bi-box-arrow-right" /> Log out</button>
        </div>
      )}
    </div>
  );
}

export default function Navbar({ onMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [pending, setPending] = useState(0);
  const input = useRef(null);
  const group = groups.find((g) => g.links.some((l) => l.to === pathname));
  const page = group?.links.find((l) => l.to === pathname);

  useEffect(() => {
    leaveApi.list("Pending").then((r) => setPending(r.length)).catch(() => {});
  }, [pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function search(e) {
    e.preventDefault();
    navigate(`/employees?search=${encodeURIComponent(term.trim())}`);
    setTerm("");
  }

  return (
    <header className="navbar">
      <button className="icon-btn menu" onClick={onMenu} aria-label="Menu">
        <i className="bi bi-list" />
      </button>
      <div className="breadcrumb">{group?.title} / <strong>{page?.label}</strong></div>
      <form className="search" onSubmit={search} role="search">
        <i className="bi bi-search" />
        <input ref={input} value={term} onChange={(e) => setTerm(e.target.value)}
          placeholder="Search employees or departments" aria-label="Search employees" />
        <kbd>Ctrl K</kbd>
      </form>
      <Link className="icon-btn bell" to="/leave" aria-label={`${pending} pending leave requests`}>
        <i className="bi bi-bell" />
        {pending > 0 && <span className="count">{pending}</span>}
      </Link>
      <button className="btn" onClick={exportEmployees}>
        <i className="bi bi-download" /> <span className="export-text">Export employees</span>
      </button>
      <UserMenu />
    </header>
  );
}