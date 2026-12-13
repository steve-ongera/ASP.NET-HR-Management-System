import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./components/applayout.jsx";
import Login from "./pages/login.jsx";
import Employees from "./pages/employees.jsx";
import Attendance from "./pages/attendance.jsx";
import LeaveRequests from "./pages/leaverequests.jsx";
import Dashboard from "./pages/dashboard.jsx";
import Payroll from "./pages/payroll.jsx";
import Reports from "./pages/reports.jsx";
import "./styles/main.css";


createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/leave" element={<LeaveRequests />} />
          <Route path="/payroll" element={<Payroll />} />
          <Route path="/reports" element={<Reports />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
