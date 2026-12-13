import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { groups } from "./sidebar.jsx";
import { employeeApi, leaveApi } from "../services/api.js";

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
    </header>
  );
}