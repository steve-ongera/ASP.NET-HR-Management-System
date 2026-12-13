const BASE = "http://localhost:5080/api";

export const getUser = () => JSON.parse(localStorage.getItem("user"));

export function logout() {
  localStorage.removeItem("user");
  window.location.href = "/login";
}

async function request(path, method = "GET", body) {
  const user = getUser();
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(user && { Authorization: `Bearer ${user.token}` }),
    },
    body: body && JSON.stringify(body),
  });

  // Token expired or invalid: send the user back to login
  if (res.status === 401 && path !== "/auth/login") logout();

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const validation = data?.errors && Object.values(data.errors).flat().join(" ");
    throw new Error(data?.message || validation || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, "POST", body),
  put: (path, body) => request(path, "PUT", body),
  delete: (path) => request(path, "DELETE"),
};

export const authApi = {
  login: (data) => api.post("/auth/login", data),
  createHr: (data) => api.post("/auth/hr-users", data),
};

export const employeeApi = {
  list: (search = "") => api.get(`/employees?search=${encodeURIComponent(search)}`),
  create: (data) => api.post("/employees", data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  deactivate: (id) => api.delete(`/employees/${id}`),
};

export const attendanceApi = {
  byDate: (date) => api.get(`/attendance?date=${date}`),
  mark: (data) => api.post("/attendance", data),
};

export const leaveApi = {
  list: (status = "") => api.get(`/leave-requests?status=${status}`),
  create: (data) => api.post("/leave-requests", data),
  setStatus: (id, status) => api.put(`/leave-requests/${id}/status`, { status }),
};

export const payrollApi = {
  list: (year, month) => api.get(`/payroll?year=${year}&month=${month}`),
  generate: (year, month) => api.post("/payroll/generate", { year, month }),
  adjust: (id, data) => api.put(`/payroll/${id}`, data),
  setStatus: (id, status) => api.put(`/payroll/${id}/status`, { status }),
  remove: (id) => api.delete(`/payroll/${id}`),
};

export const dashboardApi = { get: () => api.get("/dashboard") };
export const reportApi = { get: (year) => api.get(`/reports?year=${year}`) };