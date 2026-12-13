import { useEffect, useState } from "react";
import Modal, { Details } from "../components/modal.jsx";
import { employeeApi, leaveApi } from "../services/api.js";

const empty = { employeeId: "", type: "Annual", startDate: "", endDate: "", reason: "" };
const badge = { Approved: "badge ok", Rejected: "badge bad", Pending: "badge" };

export default function LeaveRequests() {
  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState(null);

  const fail = (e) => setError(e.message);
  const load = () => leaveApi.list(filter).then(setRows).catch(fail);

  useEffect(() => { employeeApi.list().then(setEmployees).catch(fail); }, []);
  useEffect(() => { load(); }, [filter]);

  const bind = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  async function run(action) {
    setError("");
    try { await action(); await load(); } catch (e) { fail(e); }
  }

  function submit(e) {
    e.preventDefault();
    run(async () => {
      await leaveApi.create({ ...form, employeeId: Number(form.employeeId) });
      setForm(empty);
      setAdding(false);
    });
  }

  return (
    <>
      <div className="card">
        <button className="btn" onClick={() => { setError(""); setAdding(true); }}>
          <i className="bi bi-plus-lg" /> New request
        </button>
        {!adding && <p className="error">{error}</p>}
        <label className="toolbar">Status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All</option><option>Pending</option><option>Approved</option><option>Rejected</option>
          </select>
        </label>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.employeeName}</td><td>{r.type}</td><td>{r.startDate}</td><td>{r.endDate}</td>
                  <td>{r.reason}</td>
                  <td><span className={badge[r.status]}>{r.status}</span></td>
                  <td className="actions">
                    <button className="btn ghost" onClick={() => setViewing(r)}>View</button>
                    {r.status === "Pending" && (
                      <>
                        <button className="btn" onClick={() => run(() => leaveApi.setStatus(r.id, "Approved"))}>Approve</button>
                        <button className="btn danger" onClick={() => run(() => leaveApi.setStatus(r.id, "Rejected"))}>Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="7">No leave requests.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {adding && (
        <Modal title="New leave request" onClose={() => { setError(""); setAdding(false); }}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Employee
            <select required {...bind("employeeId")}>
              <option value="">Choose an employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </label>
          <label>Type
            <select {...bind("type")}><option>Annual</option><option>Sick</option><option>Unpaid</option></select>
          </label>
          <label>Start date<input type="date" required {...bind("startDate")} /></label>
          <label>End date<input type="date" required min={form.startDate} {...bind("endDate")} /></label>
          <label>Reason<input {...bind("reason")} /></label>
        </div>
        <p className="error">{error}</p>
        <button className="btn">Submit request</button>
      </form>
        </Modal>
      )}
      {viewing && (
        <Modal title="Leave request" onClose={() => setViewing(null)}>
          <Details items={[["Employee", viewing.employeeName], ["Type", viewing.type],
            ["From", viewing.startDate], ["To", viewing.endDate],
            ["Status", viewing.status], ["Reason", viewing.reason]]} />
        </Modal>
      )}
    </>
  );
}
