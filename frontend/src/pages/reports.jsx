import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, XAxis, YAxis, Tooltip } from "recharts";
import { reportApi } from "../services/api.js";

const colors = ["#0f4c5c", "#e3a21a", "#b3261e"];

const Report = ({ title, rows, children }) => (
  <div className="card">
    <h2>{title}</h2>
    {rows.length ? <ResponsiveContainer width="100%" height={260}>{children}</ResponsiveContainer>
      : <p>No data for this year.</p>}
  </div>
);

export default function Reports() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    reportApi.get(year).then(setData).catch((e) => setError(e.message));
  }, [year]);

  const bars = (rows, x, y) => (
    <BarChart data={rows}>
      <XAxis dataKey={x} /><YAxis width={80} allowDecimals={false} /><Tooltip />
      <Bar dataKey={y} fill="#0f4c5c" />
    </BarChart>
  );

  return (
    <>
      <label className="toolbar">Year
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[0, 1, 2].map((n) => <option key={n}>{new Date().getFullYear() - n}</option>)}
        </select>
      </label>
      {error && <p className="error">{error}</p>}
      {data && (
        <div className="charts">
          <Report title="Net payroll by department (KSh)" rows={data.payrollByDepartment}>
            {bars(data.payrollByDepartment, "department", "total")}
          </Report>
          <Report title="Approved leave by type" rows={data.leaveByType}>
            <PieChart>
              <Pie data={data.leaveByType.map((r, i) => ({ ...r, fill: colors[i % 3] }))}
                dataKey="count" nameKey="type" label={(p) => p.name} />
              <Tooltip />
            </PieChart>
          </Report>
          <Report title="Attendance by status" rows={data.attendanceByStatus}>
            {bars(data.attendanceByStatus, "status", "count")}
          </Report>
        </div>
      )}
    </>
  );
}
