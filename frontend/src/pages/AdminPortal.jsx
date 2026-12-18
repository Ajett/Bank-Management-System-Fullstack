import React, { useEffect, useState } from 'react';
import {
  Users, Landmark, HandCoins, Search, Plus, CheckCircle2, AlertCircle,
  Sparkles, Trash2, ShieldCheck, XCircle, AlertTriangle, Unlock, PlayCircle, LifeBuoy
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { adminApi, bankingApi } from '../api/client';
import StatusBadge, { formatINR } from '../components/StatusBadge';

const COLORS = ['#10b981', '#f59e0b', '#64748b'];

export default function AdminPortal({ activeTab }) {
  const [dashboard, setDashboard] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loans, setLoans] = useState([]);
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [banner, setBanner] = useState(null);

  const [showAddCust, setShowAddCust] = useState(false);
  const [custForm, setCustForm] = useState({
    name: '', fatherName: '', dob: '1997-01-15', email: '', phone: '',
    address: '', aadhaarNo: '', panNo: '', nomineeName: '', nomineeRelation: '',
  });
  const [showOpenAcc, setShowOpenAcc] = useState(false);
  const [accForm, setAccForm] = useState({ customerId: '', accountType: 'SAVINGS', branchName: 'New Delhi Main Branch', initialBalance: '10000', pin: '1234' });

  const notify = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const loadAll = async (q = searchQ) => {
    try {
      const [dash, custs, accs, lns, frauds, tktList, txs, logs] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getCustomers(q),
        adminApi.getAccounts(),
        bankingApi.getLoans(),
        adminApi.getFraudAlerts(),
        bankingApi.getTickets(),
        bankingApi.getTransactions(),
        adminApi.getAuditLogs(),
      ]);
      setDashboard(dash);
      setCustomers(custs);
      setAccounts(accs);
      setLoans(lns);
      setFraudAlerts(frauds);
      setTickets(tktList);
      setTransactions(txs);
      setAuditLogs(logs);
      if (custs.length > 0 && !accForm.customerId) {
        setAccForm((f) => ({ ...f, customerId: String(custs[0].customerId) }));
      }
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to load admin data.');
    }
  };

  useEffect(() => {
    loadAll('');
  }, []);

  const accountPie = dashboard
    ? [
        { name: 'Active', value: dashboard.activeAccounts },
        { name: 'Frozen', value: dashboard.frozenAccounts },
        { name: 'Closed', value: dashboard.closedAccounts },
      ]
    : [];

  const volumeBars = dashboard
    ? [
        { name: 'Deposits', amount: Number(dashboard.totalDeposits) },
        { name: 'Withdrawals', amount: Number(dashboard.totalWithdrawals) },
        { name: 'Bank Liquidity', amount: Number(dashboard.totalBankBalance) },
      ]
    : [];

  return (
    <div className="space-y-6">
      {banner && (
        <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium border ${
          banner.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* ADMIN OVERVIEW */}
      {activeTab === 'overview' && dashboard && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>TOTAL BANK LIQUIDITY</span>
                <Landmark className="w-4 h-4 text-bank-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(dashboard.totalBankBalance)}</p>
              <p className="text-xs text-emerald-600 mt-1">{dashboard.activeAccounts} Active Accounts</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>CUSTOMERS & TICKETS</span>
                <Users className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{dashboard.totalCustomers} Customers</p>
              <p className="text-xs text-amber-600 mt-1">{dashboard.pendingKycCount} Pending KYC • {dashboard.openTickets} Open Tickets</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>LOANS & FRAUD ALERTS</span>
                <HandCoins className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{dashboard.pendingLoans} Pending Loans</p>
              <p className="text-xs text-rose-600 mt-1">{dashboard.flaggedTransactions} Flagged Txns</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-col justify-between gap-2">
              <button
                onClick={async () => {
                  try { const res = await adminApi.creditInterest(); notify('success', res.message); loadAll(); }
                  catch (err) { notify('error', err.response?.data?.message || 'Interest run failed.'); }
                }}
                className="w-full bg-bank-700 hover:bg-bank-900 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Credit Monthly Interest
              </button>
              <button
                onClick={async () => {
                  try { const res = await adminApi.runScheduler(); notify('success', res.message); loadAll(); }
                  catch (err) { notify('error', err.response?.data?.message || 'Scheduler run failed.'); }
                }}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Execute Due Auto-Pay / RD
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <h4 className="font-bold text-sm text-slate-800 mb-4">Liquidity & Volume Metrics</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeBars}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar dataKey="amount" fill="#1e3a8a" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <h4 className="font-bold text-sm text-slate-800 mb-4">Account Status Distribution</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={accountPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                      {accountPie.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMERS & KYC TAB */}
      {activeTab === 'customers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={(e) => { e.preventDefault(); loadAll(searchQ); }} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search name, email, phone, PAN, ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Search</button>
            </form>
            <button onClick={() => setShowAddCust(true)} className="bg-bank-700 hover:bg-bank-900 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Customer
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone / PAN</th>
                  <th className="px-4 py-3">Accounts</th>
                  <th className="px-4 py-3">KYC</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.customerId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">#{c.customerId}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.phone} • {c.panNo}</td>
                    <td className="px-4 py-3 font-semibold">{c.accountCount}</td>
                    <td className="px-4 py-3"><StatusBadge value={c.kycStatus} /></td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      {c.kycStatus !== 'VERIFIED' && (
                        <>
                          <button onClick={async () => { await adminApi.updateKyc(c.customerId, 'VERIFIED'); notify('success', 'KYC Verified'); loadAll(); }}
                            className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-semibold hover:bg-emerald-100">
                            Verify KYC
                          </button>
                          {c.kycStatus !== 'REJECTED' && (
                            <button onClick={async () => { await adminApi.updateKyc(c.customerId, 'REJECTED'); notify('success', 'KYC Rejected'); loadAll(); }}
                              className="text-xs bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg font-semibold hover:bg-rose-100">
                              Reject
                            </button>
                          )}
                        </>
                      )}
                      {c.accountCount === 0 && (
                        <button onClick={async () => { await adminApi.deleteCustomer(c.customerId); notify('success', 'Customer deleted'); loadAll(); }}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACCOUNTS TAB */}
      {activeTab === 'accounts' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-800">All Bank Accounts</h3>
            <button onClick={() => setShowOpenAcc(true)} className="bg-bank-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Open Account
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Account No / UPI</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type / Branch</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((a) => (
                  <tr key={a.accountNo} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold">{a.accountNo}</p>
                      <p className="text-[11px] font-mono text-indigo-600">{a.upiId}</p>
                    </td>
                    <td className="px-4 py-3">{a.customerName} (#{a.customerId})</td>
                    <td className="px-4 py-3 text-xs">{a.accountType} • {a.branchName}</td>
                    <td className="px-4 py-3 font-bold">{formatINR(a.balance)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <StatusBadge value={a.status} />
                        {a.pinLocked && <StatusBadge value="BLOCKED" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 flex flex-wrap gap-1.5 text-xs">
                      {a.pinLocked && (
                        <button onClick={async () => { await adminApi.unlockPin(a.accountNo); notify('success', 'PIN unlocked!'); loadAll(); }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold flex items-center gap-1">
                          <Unlock className="w-3 h-3" /> Unlock PIN
                        </button>
                      )}
                      {a.status === 'ACTIVE' && (
                        <button onClick={async () => { await adminApi.updateAccountStatus(a.accountNo, 'FROZEN'); loadAll(); }}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold">Freeze</button>
                      )}
                      {a.status === 'FROZEN' && (
                        <button onClick={async () => { await adminApi.updateAccountStatus(a.accountNo, 'ACTIVE'); loadAll(); }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">Unfreeze</button>
                      )}
                      {a.status !== 'CLOSED' && (
                        <button onClick={async () => {
                          try { await adminApi.updateAccountStatus(a.accountNo, 'CLOSED'); notify('success', 'Account closed'); loadAll(); }
                          catch (err) { notify('error', err.response?.data?.message || 'Cannot close account.'); }
                        }} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">Close</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LOAN APPROVAL DESK */}
      {activeTab === 'loans' && (
        <div className="space-y-3">
          {loans.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{l.loanNumber}</span>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 rounded-md">{l.loanType}</span>
                  <StatusBadge value={l.status} />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Applicant: <strong>{l.customerName}</strong> • Linked A/C {l.linkedAccountNo} • Purpose: {l.purpose}
                </p>
                <p className="text-sm mt-2">
                  Amount: <strong>{formatINR(l.principalAmount)}</strong> @ {l.interestRate}% for {l.tenureMonths}m (EMI: <strong>{formatINR(l.emiAmount)}</strong>)
                </p>
              </div>
              {l.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button onClick={async () => {
                    try { await adminApi.decideLoan(l.id, true); notify('success', 'Loan approved & disbursed!'); loadAll(); }
                    catch (err) { notify('error', err.response?.data?.message || 'Approval failed.'); }
                  }} className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" /> Approve & Disburse
                  </button>
                  <button onClick={async () => { await adminApi.decideLoan(l.id, false); notify('success', 'Loan rejected.'); loadAll(); }}
                    className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* FRAUD ALERTS TAB */}
      {activeTab === 'fraud' && (
        <div className="space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" /> Flagged High-Value & Anomaly Transactions
          </h3>
          {fraudAlerts.map((t) => (
            <div key={t.transactionId} className="bg-white rounded-2xl p-5 border border-rose-200 card-shadow flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm">{t.referenceNo}</span>
                  <StatusBadge value="BLOCKED" />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  A/C {t.accountNo} • {t.transactionType} • {t.flagReason} • {new Date(t.transactionTime).toLocaleString()}
                </p>
                <p className="text-lg font-bold text-rose-700 mt-1">{formatINR(t.amount)}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={async () => { await adminApi.clearFraudFlag(t.transactionId); notify('success', 'Flag cleared after review.'); loadAll(); }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                  Mark Safe / Clear Flag
                </button>
                <button onClick={async () => { await adminApi.updateAccountStatus(t.accountNo, 'FROZEN'); notify('success', `Account ${t.accountNo} frozen.`); loadAll(); }}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
                  Freeze Account
                </button>
              </div>
            </div>
          ))}
          {fraudAlerts.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">
              No flagged transactions right now. All accounts operating normally.
            </div>
          )}
        </div>
      )}

      {/* SUPPORT DESK TAB */}
      {activeTab === 'tickets' && (
        <div className="space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-bank-700" /> Customer Service Requests & Cheque Book Desk
          </h3>
          {tickets.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-bank-700">{t.ticketNumber}</span>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 rounded">{t.ticketType}</span>
                  <StatusBadge value={t.status === 'OPEN' ? 'PENDING' : t.status === 'RESOLVED' ? 'VERIFIED' : 'REJECTED'} />
                </div>
                <p className="font-semibold text-sm text-slate-900 mt-1">{t.subject} — <span className="text-slate-500 font-normal">{t.customerName}</span></p>
                <p className="text-xs text-slate-600 mt-1">{t.description}</p>
              </div>
              {t.status === 'OPEN' && (
                <div className="flex gap-2">
                  <button onClick={async () => {
                    const remarks = window.prompt('Resolution remarks:', 'Processed & dispatched via courier.') || 'Resolved';
                    await adminApi.resolveTicket(t.id, { status: 'RESOLVED', adminRemarks: remarks });
                    notify('success', 'Ticket resolved!');
                    loadAll();
                  }} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                    Resolve
                  </button>
                  <button onClick={async () => {
                    await adminApi.resolveTicket(t.id, { status: 'REJECTED', adminRemarks: 'Unable to fulfill request.' });
                    notify('success', 'Ticket rejected.');
                    loadAll();
                  }} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* BANK-WIDE LEDGER */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Ref No</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Type / Category</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.transactionId} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{t.referenceNo}</td>
                  <td className="px-4 py-3 font-mono text-xs">{t.accountNo}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{t.transactionType} ({t.category})</td>
                  <td className="px-4 py-3 font-bold">{formatINR(t.amount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{t.description}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(t.transactionTime).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COMPLIANCE AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{log.actorUsername} ({log.actorRole})</td>
                  <td className="px-4 py-3 text-xs font-bold text-bank-700">{log.action}</td>
                  <td className="px-4 py-3 text-xs">{log.entityType} #{log.entityId}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {showAddCust && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.createCustomer({ ...custForm, panNo: custForm.panNo.toUpperCase() });
                setShowAddCust(false);
                notify('success', 'Customer created (Portal password: Customer@123)');
                loadAll();
              } catch (err) { notify('error', err.response?.data?.message || 'Failed to create customer.'); }
            }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full grid grid-cols-2 gap-3 text-sm shadow-2xl"
          >
            <h3 className="col-span-2 font-bold text-lg">Add New Bank Customer</h3>
            <input required placeholder="Full Name" value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input placeholder="Father Name" value={custForm.fatherName} onChange={(e) => setCustForm({ ...custForm, fatherName: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input required type="date" value={custForm.dob} onChange={(e) => setCustForm({ ...custForm, dob: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input required type="email" placeholder="Email" value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input required pattern="\d{10}" placeholder="Phone (10 digits)" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input required pattern="\d{12}" placeholder="Aadhaar (12 digits)" value={custForm.aadhaarNo} onChange={(e) => setCustForm({ ...custForm, aadhaarNo: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <input required placeholder="PAN (ABCDE1234F)" value={custForm.panNo} onChange={(e) => setCustForm({ ...custForm, panNo: e.target.value })} className="px-3 py-2 rounded-xl border uppercase" />
            <input required placeholder="Address" value={custForm.address} onChange={(e) => setCustForm({ ...custForm, address: e.target.value })} className="px-3 py-2 rounded-xl border" />
            <div className="col-span-2 flex gap-2 pt-2">
              <button type="submit" className="flex-1 bg-bank-700 text-white py-2.5 rounded-xl font-semibold">Create Customer</button>
              <button type="button" onClick={() => setShowAddCust(false)} className="px-4 py-2.5 rounded-xl border">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* OPEN ACCOUNT MODAL */}
      {showOpenAcc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.openAccount({ ...accForm, customerId: Number(accForm.customerId), initialBalance: Number(accForm.initialBalance) });
                setShowOpenAcc(false);
                notify('success', 'Bank account opened!');
                loadAll();
              } catch (err) { notify('error', err.response?.data?.message || 'Could not open account.'); }
            }}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3 text-sm shadow-2xl"
          >
            <h3 className="font-bold text-lg">Open Customer Account</h3>
            <select value={accForm.customerId} onChange={(e) => setAccForm({ ...accForm, customerId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border">
              {customers.map((c) => <option key={c.customerId} value={c.customerId}>#{c.customerId} — {c.name}</option>)}
            </select>
            <select value={accForm.accountType} onChange={(e) => setAccForm({ ...accForm, accountType: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border">
              <option value="SAVINGS">SAVINGS</option>
              <option value="SALARY">SALARY</option>
              <option value="CURRENT">CURRENT</option>
            </select>
            <input required placeholder="Branch Name" value={accForm.branchName} onChange={(e) => setAccForm({ ...accForm, branchName: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border" />
            <input required type="number" min="0" placeholder="Initial Balance" value={accForm.initialBalance} onChange={(e) => setAccForm({ ...accForm, initialBalance: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border" />
            <input required pattern="\d{4}" maxLength={4} placeholder="4-Digit PIN" value={accForm.pin} onChange={(e) => setAccForm({ ...accForm, pin: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border" />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-bank-700 text-white py-2.5 rounded-xl font-semibold">Open Account</button>
              <button type="button" onClick={() => setShowOpenAcc(false)} className="px-4 py-2.5 rounded-xl border">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
