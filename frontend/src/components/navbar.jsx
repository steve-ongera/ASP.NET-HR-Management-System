import { useLocation } from "react-router-dom";
import { links } from "./sidebar.jsx";
import { getUser, logout } from "../services/api.js";

export default function Navbar({ onMenu }) {
  const { pathname } = useLocation();
  const user = getUser();
  const title = links.find((l) => l.to === pathname)?.label;

  return (
    <header className="navbar">
      <button className="btn ghost menu" onClick={onMenu} aria-label="Menu">
        <i className="bi bi-list" />
      </button>
      <h1>{title}</h1>
      <span className="who">{user.fullName} <span className="badge">{user.role}</span></span>
      <button className="btn ghost" onClick={logout}>
        <i className="bi bi-box-arrow-right" /> Log out
      </button>
    </header>
  );
}
