import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const baseURL = rawApiBase
  ? (rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`)
  : '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ajeetbank_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('ajeetbank_token');
      localStorage.removeItem('ajeetbank_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  changePassword: (data) => api.post('/auth/change-password', data).then((r) => r.data),
  loginHistory: () => api.get('/auth/login-history').then((r) => r.data),
};

export const bankingApi = {
  getProfile: () => api.get('/banking/profile').then((r) => r.data),
  submitKyc: (data) => api.post('/banking/kyc/submit', data).then((r) => r.data),
  getAccounts: () => api.get('/banking/accounts').then((r) => r.data),
  openAccount: (data) => api.post('/banking/accounts/open', data).then((r) => r.data),
  changePin: (data) => api.post('/banking/accounts/change-pin', data).then((r) => r.data),

  requestOtp: (purpose = 'TRANSFER') => api.post('/banking/otp/request', null, { params: { purpose } }).then((r) => r.data),
  lookupUpi: (upiId) => api.get('/banking/upi/lookup', { params: { upiId } }).then((r) => r.data),
  upiPay: (data) => api.post('/banking/transactions/upi-pay', data).then((r) => r.data),

  deposit: (data) => api.post('/banking/transactions/deposit', data).then((r) => r.data),
  withdraw: (data) => api.post('/banking/transactions/withdraw', data).then((r) => r.data),
  transfer: (data) => api.post('/banking/transactions/transfer', data).then((r) => r.data),
  getTransactions: (params = {}) => api.get('/banking/transactions', { params }).then((r) => r.data),
  downloadStatementPdf: (accountNo) =>
    api.get(`/banking/accounts/${accountNo}/statement/pdf`, { responseType: 'blob' }).then((r) => r.data),
  downloadStatementCsv: (accountNo) =>
    api.get(`/banking/accounts/${accountNo}/statement/csv`, { responseType: 'blob' }).then((r) => r.data),

  getBeneficiaries: () => api.get('/banking/beneficiaries').then((r) => r.data),
  addBeneficiary: (data) => api.post('/banking/beneficiaries', data).then((r) => r.data),
  deleteBeneficiary: (id) => api.delete(`/banking/beneficiaries/${id}`).then((r) => r.data),

  getScheduledPayments: () => api.get('/banking/scheduled-payments').then((r) => r.data),
  createScheduledPayment: (data) => api.post('/banking/scheduled-payments', data).then((r) => r.data),
  toggleScheduledPayment: (id) => api.patch(`/banking/scheduled-payments/${id}/toggle`).then((r) => r.data),

  getLoans: () => api.get('/banking/loans').then((r) => r.data),
  applyLoan: (data) => api.post('/banking/loans/apply', data).then((r) => r.data),
  payEmi: (loanId, pin) => api.post(`/banking/loans/${loanId}/pay-emi`, { pin }).then((r) => r.data),
  calculateEmi: (principal, rate, months) =>
    api.get('/banking/loans/calculate-emi', { params: { principal, rate, months } }).then((r) => r.data),

  getFds: () => api.get('/banking/fixed-deposits').then((r) => r.data),
  bookFd: (data) => api.post('/banking/fixed-deposits', data).then((r) => r.data),
  closeFd: (id) => api.post(`/banking/fixed-deposits/${id}/close`).then((r) => r.data),

  getRds: () => api.get('/banking/recurring-deposits').then((r) => r.data),
  bookRd: (data) => api.post('/banking/recurring-deposits', data).then((r) => r.data),
  payRd: (id) => api.post(`/banking/recurring-deposits/${id}/pay`).then((r) => r.data),
  closeRd: (id) => api.post(`/banking/recurring-deposits/${id}/close`).then((r) => r.data),

  getCards: () => api.get('/banking/cards').then((r) => r.data),
  issueCard: (data) => api.post('/banking/cards/issue', data).then((r) => r.data),
  toggleCard: (id) => api.patch(`/banking/cards/${id}/toggle`).then((r) => r.data),

  getNotifications: () => api.get('/banking/notifications').then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/banking/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch('/banking/notifications/read-all').then((r) => r.data),

  getTickets: () => api.get('/banking/tickets').then((r) => r.data),
  createTicket: (data) => api.post('/banking/tickets', data).then((r) => r.data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getCustomers: (q) => api.get('/admin/customers', { params: q ? { q } : {} }).then((r) => r.data),
  createCustomer: (data) => api.post('/admin/customers', data).then((r) => r.data),
  updateCustomer: (id, data) => api.put(`/admin/customers/${id}`, data).then((r) => r.data),
  updateKyc: (id, status) => api.patch(`/admin/customers/${id}/kyc`, null, { params: { status } }).then((r) => r.data),
  deleteCustomer: (id) => api.delete(`/admin/customers/${id}`).then((r) => r.data),
  getAccounts: () => api.get('/admin/accounts').then((r) => r.data),
  openAccount: (data) => api.post('/admin/accounts', data).then((r) => r.data),
  updateAccountStatus: (accountNo, status) =>
    api.patch(`/admin/accounts/${accountNo}/status`, null, { params: { status } }).then((r) => r.data),
  unlockPin: (accountNo) => api.post(`/admin/accounts/${accountNo}/unlock-pin`).then((r) => r.data),
  creditInterest: () => api.post('/admin/interest/credit').then((r) => r.data),
  runScheduler: () => api.post('/admin/scheduler/run').then((r) => r.data),
  getFraudAlerts: () => api.get('/admin/fraud-alerts').then((r) => r.data),
  clearFraudFlag: (txId) => api.patch(`/admin/fraud-alerts/${txId}/clear`).then((r) => r.data),
  decideLoan: (loanId, approve) =>
    api.patch(`/admin/loans/${loanId}/decision`, null, { params: { approve } }).then((r) => r.data),
  resolveTicket: (ticketId, data) => api.patch(`/admin/tickets/${ticketId}/resolve`, data).then((r) => r.data),
  getAuditLogs: () => api.get('/admin/audit-logs').then((r) => r.data),
};

export const chatbotApi = {
  sendMessage: (message) => api.post('/chatbot/message', { message }).then((r) => r.data),
  getHistory: () => api.get('/chatbot/history').then((r) => r.data),
  clearHistory: () => api.delete('/chatbot/history').then((r) => r.data),
};

export default api;
