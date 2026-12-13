import { useEffect, useState } from "react";
import { attendanceApi, employeeApi } from "../services/api.js";

const toApiTime = (t) => (t ? t.slice(0, 5) + ":00" : null);

function Row({ employee, record, date }) {
  const [status, setStatus] = useState(record?.status ?? "Present");
  const [checkIn, setIn] = useState(record?.checkIn?.slice(0, 5) ?? "");
  const [checkOut, setOut] = useState(record?.checkOut?.slice(0, 5) ?? "");
  const [message, setMessage] = useState(record ? "Saved" : "Not marked");

  async function save() {
    try {
      await attendanceApi.mark({
        employeeId: employee.id, date, status,
        checkIn: toApiTime(checkIn), checkOut: toApiTime(checkOut),
      });
      setMessage("Saved");
    } catch (e) { setMessage(e.message); }
  }

  return (
    <tr>
      <td>{employee.fullName}</td>
      <td>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>Present</option><option>Late</option><option>Absent</option>
        </select>
      </td>
      <td><input aria-label="Check in" type="time" value={checkIn} onChange={(e) => setIn(e.target.value)} /></td>
      <td><input aria-label="Check out" type="time" value={checkOut} onChange={(e) => setOut(e.target.value)} /></td>
      <td><button className="btn" onClick={save}>Save</button></td>
      <td>{message}</td>
    </tr>
  );
}

export default function Attendance() {
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true; // ignore replies for a date we have moved away from
    setData(null);
    setError("");
    Promise.all([employeeApi.list(), attendanceApi.byDate(date)])
      .then(([employees, records]) => current && setData({ employees, records }))
      .catch((e) => current && setError(e.message));
    return () => { current = false; };
  }, [date]);

  return (
    <div className="card">
      <label className="toolbar">Date
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </label>
      <p className="error">{error}</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Status</th><th>In</th><th>Out</th><th></th><th></th></tr></thead>
          <tbody>
            {data?.employees.map((emp) => (
              <Row key={`${date}-${emp.id}`} employee={emp} date={date}
                record={data.records.find((r) => r.employeeId === emp.id)} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
