import { useEffect, useState } from "react";
import { getUser, payrollApi } from "../services/api.js";

const money = (n) => `KSh ${n.toLocaleString()}`;

function Row({ row, isAdmin, run }) {
  const [allowances, setAllowances] = useState(row.allowances);
  const [deductions, setDeductions] = useState(row.deductions);
  const draft = row.status === "Draft";

  const input = (label, value, set) =>
    draft ? (
      <input aria-label={label} type="number" min="0" step="any" value={value}
        onChange={(e) => set(e.target.value)} />
    ) : money(value);

  return (
    <tr>
      <td>{row.employeeName}</td>
      <td>{money(row.basicSalary)}</td>
      <td>{input("Allowances", allowances, setAllowances)}</td>
      <td>{input("Deductions", deductions, setDeductions)}</td>
      <td>{money(row.netPay)}</td>
      <td><span className={row.status === "Paid" ? "badge ok" : "badge"}>{row.status}</span></td>
      <td className="actions">
        {draft && (
          <>
            <button className="btn ghost" onClick={() => run(() => payrollApi.adjust(row.id,
              { allowances: Number(allowances), deductions: Number(deductions) }))}>Save</button>
            <button className="btn danger" onClick={() => run(() => payrollApi.remove(row.id))}>Delete</button>
          </>
        )}
        {isAdmin && draft && (
          <button className="btn" onClick={() => run(() => payrollApi.setStatus(row.id, "Approved"))}>Approve</button>
        )}
        {isAdmin && row.status === "Approved" && (
          <button className="btn" onClick={() => run(() => payrollApi.setStatus(row.id, "Paid"))}>Mark paid</button>
        )}
      </td>
    </tr>
  );
}

export default function Payroll() {
  const [period, setPeriod] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [year, month] = period.split("-").map(Number);
  const isAdmin = getUser().role === "Admin";

  const load = () => payrollApi.list(year, month).then(setRows).catch((e) => setError(e.message));
  useEffect(() => { setRows([]); setError(""); load(); }, [period]);

  async function run(action) {
    setError("");
    try { await action(); await load(); } catch (e) { setError(e.message); }
  }

  return (
    <div className="card">
      <div className="toolbar">
        <label>Month
          <input type="month" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} />
        </label>
        <button className="btn" onClick={() => run(() => payrollApi.generate(year, month))}>Generate payroll</button>
        <strong>Total net pay: {money(rows.reduce((sum, r) => sum + r.netPay, 0))}</strong>
      </div>
      <p className="error">{error}</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Net pay</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <Row key={`${r.id}-${r.allowances}-${r.deductions}`} row={r} isAdmin={isAdmin} run={run} />
            ))}
            {!rows.length && <tr><td colSpan="7">No payroll for this month yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
