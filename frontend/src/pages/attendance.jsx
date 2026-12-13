import { useEffect, useState } from "react";
import Modal, { Details } from "../components/modal.jsx";
import { attendanceApi, employeeApi } from "../services/api.js";

const toApiTime = (t) => (t ? t.slice(0, 5) + ":00" : null);
const short = (t) => t?.slice(0, 5) ?? "";

export default function Attendance() {
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [modal, setModal] = useState(null); // { mode, employee, record }
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  const fail = (e) => setError(e.message);
  useEffect(() => { employeeApi.list().then(setEmployees).catch(fail); }, []);
  useEffect(() => {
    let current = true;
    setRecords([]);
    attendanceApi.byDate(date).then((r) => current && setRecords(r)).catch(fail);
    return () => { current = false; };
  }, [date]);

  function show(mode, employee, record) {
    setError("");
    setForm({ status: record?.status ?? "Present", checkIn: short(record?.checkIn), checkOut: short(record?.checkOut) });
    setModal({ mode, employee, record });
  }
  const bind = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const close = () => { setError(""); setModal(null); };

  async function save(e) {
    e.preventDefault();
    try {
      await attendanceApi.mark({
        employeeId: modal.employee.id, date, status: form.status,
        checkIn: toApiTime(form.checkIn), checkOut: toApiTime(form.checkOut),
      });
      setRecords(await attendanceApi.byDate(date));
      close();
    } catch (err) { fail(err); }
  }

  return (
    <div className="card">
      <div className="toolbar">
        <input aria-label="Date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>
      {!modal && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Status</th><th>In</th><th>Out</th><th>Actions</th></tr></thead>
          <tbody>
            {employees.map((emp) => {
              const rec = records.find((r) => r.employeeId === emp.id);
              return (
                <tr key={emp.id}>
                  <td>{emp.fullName}</td><td>{rec?.status ?? "Not marked"}</td>
                  <td>{short(rec?.checkIn)}</td><td>{short(rec?.checkOut)}</td>
                  <td className="actions">
                    <button className="btn ghost" onClick={() => show("view", emp, rec)}>View</button>
                    <button className="btn ghost" onClick={() => show("edit", emp, rec)}>{rec ? "Edit" : "Mark"}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={`${modal.employee.fullName}, ${date}`} onClose={close}>
          {modal.mode === "view" ? (
            <Details items={[["Department", modal.employee.department], ["Status", modal.record?.status ?? "Not marked"],
              ["Check in", short(modal.record?.checkIn)], ["Check out", short(modal.record?.checkOut)]]} />
          ) : (
            <form onSubmit={save}>
              <div className="form-grid">
                <label>Status<select {...bind("status")}><option>Present</option><option>Late</option><option>Absent</option></select></label>
                <label>Check in<input type="time" {...bind("checkIn")} /></label>
                <label>Check out<input type="time" {...bind("checkOut")} /></label>
              </div>
              <p className="error">{error}</p>
              <button className="btn">Save attendance</button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
