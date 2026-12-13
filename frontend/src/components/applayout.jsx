import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "./sidebar.jsx";
import Navbar from "./navbar.jsx";
import { getUser } from "../services/api.js";

export default function AppLayout() {
  const [open, setOpen] = useState(false); // sidebar on small screens

  if (!getUser()) return <Navigate to="/login" replace />;

  return (
    <div className="layout">
      <Sidebar open={open} onNavigate={() => setOpen(false)} />
      <div className="main">
        <Navbar onMenu={() => setOpen(!open)} />
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
