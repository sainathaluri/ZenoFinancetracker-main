import axios from "axios";

const BASE = "http://127.0.0.1:8000";

const api = axios.create({ baseURL: BASE });

// Attach JWT token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Cash Sources ──────────────────────────────────────────────────────────
export const cashSourcesApi = {
  getAll: (params = {}) => api.get("/api/cash-sources/", { params }).then((r) => r.data),
  getOne: (id) => api.get(`/api/cash-sources/${id}`).then((r) => r.data),
  create: (data) => api.post("/api/cash-sources/", data).then((r) => r.data),
  update: (id, data) => api.put(`/api/cash-sources/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/api/cash-sources/${id}`).then((r) => r.data),
};

// ── Payees ────────────────────────────────────────────────────────────────
export const payeesApi = {
  getAll: (params = {}) => api.get("/api/payees/", { params }).then((r) => r.data),
  getOne: (id) => api.get(`/api/payees/${id}`).then((r) => r.data),
  create: (data) => api.post("/api/payees/", data).then((r) => r.data),
  update: (id, data) => api.put(`/api/payees/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/api/payees/${id}`).then((r) => r.data),
};

// ── Bank Accounts ─────────────────────────────────────────────────────────
export const bankAccountsApi = {
  getAll: (params = {}) => api.get("/api/bank-accounts/", { params }).then((r) => r.data),
  getOne: (id) => api.get(`/api/bank-accounts/${id}`).then((r) => r.data),
  create: (data) => api.post("/api/bank-accounts/", data).then((r) => r.data),
  update: (id, data) => api.put(`/api/bank-accounts/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/api/bank-accounts/${id}`).then((r) => r.data),
};

// ── Bills ─────────────────────────────────────────────────────────────────
export const billsApi = {
  getAll: (params = {}) => api.get("/api/bills/", { params }).then((r) => r.data),
  getOne: (id) => api.get(`/api/bills/${id}`).then((r) => r.data),
  create: (data) => api.post("/api/bills/", data).then((r) => r.data),
  update: (id, data) => api.put(`/api/bills/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/api/bills/${id}`).then((r) => r.data),
  uploadAttachment: (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post(`/api/bills/${id}/attachment`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    }).then((r) => r.data);
  },
  removeAttachment: (id) => api.delete(`/api/bills/${id}/attachment`).then((r) => r.data),
};

// ── Reconcile ────────────────────────────────────────────────────────────
export const reconcileApi = {
  getTransactions: (params = {}) =>
    api.get("/api/reconcile/", { params }).then((r) => r.data),
  getUnmatchedBills: (params = {}) =>
    api.get("/api/reconcile/unmatched-bills", { params }).then((r) => r.data),
  match: (data) => api.post("/api/reconcile/match", data).then((r) => r.data),
  unmatch: (transactionId) =>
    api.delete(`/api/reconcile/unmatch/${transactionId}`).then((r) => r.data),
};

// ── Cash Transactions ─────────────────────────────────────────────────────
export const cashTxApi = {
  getAll: (params = {}) =>
    api.get("/api/cash-transactions/", { params }).then((r) => r.data),
  getSummary: (params = {}) =>
    api.get("/api/cash-transactions/summary", { params }).then((r) => r.data),
  getOne: (id) => api.get(`/api/cash-transactions/${id}`).then((r) => r.data),
  create: (data) => api.post("/api/cash-transactions/", data).then((r) => r.data),
  update: (id, data) =>
    api.put(`/api/cash-transactions/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/api/cash-transactions/${id}`).then((r) => r.data),
};
