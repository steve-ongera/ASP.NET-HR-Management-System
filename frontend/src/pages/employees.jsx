import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { employeeApi } from "../services/api.js";

const empty = { fullName: "", email: "", department: "", position: "", basicSalary: "", hireDate: "" };
const fields = [
  ["fullName", "Full name", "text"], ["email", "Email", "email"],
  ["department", "Department", "text"], ["position", "Position", "text"],
  ["basicSalary", "Basic salary (monthly)", "number"], ["hireDate", "Hire date", "date"],
];

export default function Employees() {
  const [rows, setRows] = useState([]);
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const setSearch = (v) => setParams(v ? { search: v } : {}, { replace: true });
  const [form, setForm] = useState(empty);
  const [id, setId] = useState(null);
  const [error, setError] = useState("");

  const load = () => employeeApi.list(search).then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [search]);

  const reset = () => { setForm(empty); setId(null); };

  async function run(action) {
    setError("");
    try { await action(); await load(); return true; }
    catch (e) { setError(e.message); return false; }
  }

  async function save(e) {
    e.preventDefault();
    const data = { ...form, basicSalary: Number(form.basicSalary) };
    const ok = await run(() => (id ? employeeApi.update(id, data) : employeeApi.create(data)));
    if (ok) reset();
  }

  return (
    <>
      <form className="card" onSubmit={save}>
        <h2>{id ? "Edit employee" : "Add employee"}</h2>
        <div className="form-grid">
          {fields.map(([name, label, type]) => (
            <label key={name}>{label}
              <input type={type} min="0" step="any" required value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
            </label>
          ))}
        </div>
        <p className="error">{error}</p>
        <div className="actions">
          <button className="btn">{id ? "Save changes" : "Add employee"}</button>
          {id && <button type="button" className="btn ghost" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <div className="card">
        <input placeholder="Search name or department" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Department</th><th>Position</th><th>Salary</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.fullName}</td><td>{r.department}</td><td>{r.position}</td>
                  <td>{r.basicSalary.toLocaleString()}</td>
                  <td className="actions">
                    <button className="btn ghost" onClick={() => { setForm(r); setId(r.id); }}>Edit</button>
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
      </div>
    </>
  );
}