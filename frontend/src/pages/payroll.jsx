import { useEffect, useState } from "react";
import Modal, { Details } from "../components/modal.jsx";
import { getUser, payrollApi } from "../services/api.js";

const money = (n) => `KSh ${n.toLocaleString()}`;

function EditForm({ row, onSave }) {
  const [allowances, setAllowances] = useState(row.allowances);
  const [deductions, setDeductions] = useState(row.deductions);

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      onSave({ allowances: Number(allowances), deductions: Number(deductions) });
    }}>
      <div className="form-grid">
        <label>Allowances
          <input type="number" min="0" step="any" required value={allowances} onChange={(e) => setAllowances(e.target.value)} />
        </label>
        <label>Deductions
          <input type="number" min="0" step="any" required value={deductions} onChange={(e) => setDeductions(e.target.value)} />
        </label>
      </div>
      <button className="btn">Save changes</button>
    </form>
  );
}

function Row({ row, isAdmin, run, show }) {
  const draft = row.status === "Draft";

  return (
    <tr>
      <td>{row.employeeName}</td>
      <td>{money(row.basicSalary)}</td>
      <td>{money(row.allowances)}</td>
      <td>{money(row.deductions)}</td>
      <td>{money(row.netPay)}</td>
      <td><span className={row.status === "Paid" ? "badge ok" : "badge"}>{row.status}</span></td>
      <td className="actions">
        <button className="btn ghost" onClick={() => show("view", row)}>View</button>
        {draft && (
          <>
            <button className="btn ghost" onClick={() => show("edit", row)}>Edit</button>
            <button className="btn danger" onClick={() =>
              window.confirm("Delete this draft?") && run(() => payrollApi.remove(row.id))}>Delete</button>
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
  const [modal, setModal] = useState(null);
  const [year, month] = period.split("-").map(Number);
  const isAdmin = getUser().role === "Admin";

  const load = () => payrollApi.list(year, month).then(setRows).catch((e) => setError(e.message));
  useEffect(() => { setRows([]); setError(""); load(); }, [period]);

  async function run(action) {
    setError("");
    try { await action(); await load(); setModal(null); } catch (e) { setError(e.message); }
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
              <Row key={r.id} row={r} isAdmin={isAdmin} run={run}
                show={(mode, row) => { setError(""); setModal({ mode, row }); }} />
            ))}
            {!rows.length && <tr><td colSpan="7">No payroll for this month yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={`${modal.mode === "edit" ? "Edit" : "View"} payslip: ${modal.row.employeeName}`}
          onClose={() => { setError(""); setModal(null); }}>
          {modal.mode === "edit" ? (
            <EditForm row={modal.row} onSave={(data) => run(() => payrollApi.adjust(modal.row.id, data))} />
          ) : (
            <Details items={[["Department", modal.row.department], ["Period", period],
              ["Basic salary", money(modal.row.basicSalary)], ["Allowances", money(modal.row.allowances)],
              ["Deductions", money(modal.row.deductions)], ["Net pay", money(modal.row.netPay)],
              ["Status", modal.row.status]]} />
          )}
          <p className="error">{error}</p>
        </Modal>
      )}
    </div>
  );
}
