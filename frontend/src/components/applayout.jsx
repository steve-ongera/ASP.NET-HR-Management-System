import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "./sidebar.jsx";
import Navbar from "./navbar.jsx";
import { getUser } from "../services/api.js";

export default function AppLayout() {
  const [open, setOpen] = useState(false); // small screens
  const [collapsed, setCollapsed] = useState(false); // large screens

  if (!getUser()) return <Navigate to="/login" replace />;

  return (
    <div className="layout">
      <Sidebar open={open} collapsed={collapsed}
        onCollapse={() => setCollapsed(!collapsed)} onNavigate={() => setOpen(false)} />
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <div className="main">
        <Navbar onMenu={() => setOpen(true)} />
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}