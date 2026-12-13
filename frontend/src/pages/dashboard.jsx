import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { dashboardApi } from "../services/api.js";

const Chart = ({ title, children }) => (
  <div className="card">
    <h2>{title}</h2>
    <ResponsiveContainer width="100%" height={260}>{children}</ResponsiveContainer>
  </div>
);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { dashboardApi.get().then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading...</p>;

  const { stats, departments, attendance, payroll } = data;
  const cards = [
    ["Employees", stats.totalEmployees, "bi-people"],
    ["Present today", stats.presentToday, "bi-person-check"],
    ["On leave today", stats.onLeaveToday, "bi-airplane"],
    ["Pending leave", stats.pendingLeave, "bi-hourglass-split"],
    ["Payroll this month (KSh)", stats.payrollThisMonth.toLocaleString(), "bi-cash-stack"],
  ];

  return (
    <>
      <div className="stats">
        {cards.map(([label, value, icon]) => (
          <div className="card stat" key={label}>
            <span><i className={`bi ${icon}`} /> {label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="charts">
        <Chart title="Employees by department">
          <BarChart data={departments}>
            <XAxis dataKey="department" /><YAxis allowDecimals={false} /><Tooltip />
            <Bar dataKey="employees" fill="#0f4c5c" />
          </BarChart>
        </Chart>
        <Chart title="Attendance, last 7 days">
          <BarChart data={attendance}>
            <XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
            <Bar dataKey="present" stackId="a" fill="#1d7a4f" />
            <Bar dataKey="late" stackId="a" fill="#e3a21a" />
            <Bar dataKey="absent" stackId="a" fill="#b3261e" />
          </BarChart>
        </Chart>
        <Chart title="Net payroll, last 6 months">
          <LineChart data={payroll.map((p) => ({ ...p, label: `${p.month}/${p.year}` }))}>
            <XAxis dataKey="label" /><YAxis width={80} /><Tooltip />
            <Line dataKey="total" stroke="#0f4c5c" strokeWidth={2} />
          </LineChart>
        </Chart>
      </div>

      <div className="card table-wrap">
        <h2>Department summary</h2>
        <table>
          <thead><tr><th>Department</th><th>Employees</th><th>Monthly basic salary (KSh)</th></tr></thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.department}>
                <td>{d.department}</td><td>{d.employees}</td><td>{d.totalSalary.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
