import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Modal, { Details } from "../components/modal.jsx";
import { employeeApi } from "../services/api.js";

const empty = { fullName: "", email: "", department: "", position: "", basicSalary: "", hireDate: "" };
const fields = [
  ["fullName", "Full name", "text"], ["email", "Email", "email"],
  ["department", "Department", "text"], ["position", "Position", "text"],
  ["basicSalary", "Basic salary (monthly)", "number"], ["hireDate", "Hire date", "date"],
];

export default function Employees() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const [rows, setRows] = useState([]);
  const [modal, setModal] = useState(null); // { mode: "add" | "edit" | "view", row }
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = () => employeeApi.list(search).then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [search]);

  const show = (mode, row) => { setError(""); setForm(row ?? empty); setModal({ mode, row }); };
  const close = () => { setError(""); setModal(null); };

  async function run(action) {
    setError("");
    try { await action(); await load(); setModal(null); }
    catch (e) { setError(e.message); }
  }

  function save(e) {
    e.preventDefault();
    const data = { ...form, basicSalary: Number(form.basicSalary) };
    run(() => (modal.mode === "edit" ? employeeApi.update(modal.row.id, data) : employeeApi.create(data)));
  }

  return (
    <div className="card">
      <div className="toolbar">
        <input aria-label="Search" placeholder="Search name or department" value={search}
          onChange={(e) => setParams(e.target.value ? { search: e.target.value } : {}, { replace: true })} />
        <button className="btn push" onClick={() => show("add")}><i className="bi bi-plus-lg" /> Add employee</button>
      </div>
      {!modal && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Department</th><th>Position</th><th>Salary</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.fullName}</td><td>{r.department}</td><td>{r.position}</td>
                <td>{r.basicSalary.toLocaleString()}</td>
                <td className="actions">
                  <button className="btn ghost" onClick={() => show("view", r)}>View</button>
                  <button className="btn ghost" onClick={() => show("edit", r)}>Edit</button>
                  <button className="btn danger" onClick={() =>
                    window.confirm(`Deactivate ${r.fullName}?`) && run(() => employeeApi.deactivate(r.id))}>
                    Deactivate
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="5">No employees found.</td></tr>}
          </tbody>
        </table>
      </div>

      {modal?.mode === "view" && (
        <Modal title="Employee details" onClose={close}>
          <Details items={fields.map(([name, label]) => [label,
            name === "basicSalary" ? `KSh ${modal.row[name].toLocaleString()}` : modal.row[name]])} />
        </Modal>
      )}
      {modal && modal.mode !== "view" && (
        <Modal title={modal.mode === "edit" ? "Edit employee" : "Add employee"} onClose={close}>
          <form onSubmit={save}>
            <div className="form-grid">
              {fields.map(([name, label, type]) => (
                <label key={name}>{label}
                  <input type={type} min="0" step="any" required value={form[name]}
                    onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
                </label>
              ))}
            </div>
            <p className="error">{error}</p>
            <button className="btn">Save employee</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
