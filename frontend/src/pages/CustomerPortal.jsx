import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Download, Plus, Shield, CheckCircle2,
  AlertCircle, FileText, Eye, EyeOff, Copy, Check, QrCode, LifeBuoy, History as HistoryIcon,
  ChevronLeft, ChevronRight, Sparkles
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { authApi, bankingApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReceiptModal from '../components/ReceiptModal';
import TransferHub from '../components/TransferHub';
import WealthAndSupport from '../components/WealthAndSupport';
import StatusBadge, { formatINR } from '../components/StatusBadge';

const PIE_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

const BANK_HIGHLIGHTS = [
  { title: 'Earn 7.25% p.a. on Fixed Deposits', sub: 'Lock in guaranteed returns for 24+ months with instant redemption.', action: 'Book FD', tab: 'fds', gradient: 'from-emerald-600 to-teal-700' },
  { title: 'Start Monthly Recurring Deposit (RD)', sub: 'Automated monthly savings starting at just ₹500/month.', action: 'Start RD', tab: 'fds', gradient: 'from-indigo-600 to-violet-700' },
  { title: 'Instant UPI & Scannable QR Payments', sub: 'Zero-fee instant transfers using your @ajeetbank UPI ID.', action: 'Pay via UPI', tab: 'transfer', gradient: 'from-blue-600 to-bank-900' },
];

export default function CustomerPortal({ activeTab, setActiveTab }) {
  const { updateKycStatus } = useAuth();
  const [highlightIdx, setHighlightIdx] = useState(0);
  const accSliderRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [scheduledPayments, setScheduledPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [fds, setFds] = useState([]);
  const [rds, setRds] = useState([]);
  const [cards, setCards] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);

  const [receipt, setReceipt] = useState(null);
  const [banner, setBanner] = useState(null);
  const [hideBalance, setHideBalance] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [showOpenAcc, setShowOpenAcc] = useState(false);

  // Filters
  const [txFilterAcc, setTxFilterAcc] = useState('');
  const [txFilterCat, setTxFilterCat] = useState('');
  const [txFromDate, setTxFromDate] = useState('');
  const [txToDate, setTxToDate] = useState('');

  // Forms
  const [newAcc, setNewAcc] = useState({ accountType: 'SAVINGS', branchName: 'Mumbai BKC Branch', initialBalance: '1000', pin: '' });
  const [cashForm, setCashForm] = useState({ mode: 'deposit', accountNo: '', amount: '', pin: '', description: '' });
  const [pinForm, setPinForm] = useState({ accountNo: '', currentPin: '', newPin: '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [kycForm, setKycForm] = useState({ aadhaarNo: '', panNo: '', address: '', nomineeName: '', nomineeRelation: '' });

  const notify = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const copyText = (key, val) => {
    navigator.clipboard.writeText(String(val));
    setCopiedId(key);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const loadAll = async () => {
    try {
      const [p, accs, txs, bens, sps, lns, fdList, rdList, cardList, tktList, logHist] = await Promise.all([
        bankingApi.getProfile(),
        bankingApi.getAccounts(),
        bankingApi.getTransactions(),
        bankingApi.getBeneficiaries(),
        bankingApi.getScheduledPayments(),
        bankingApi.getLoans(),
        bankingApi.getFds(),
        bankingApi.getRds(),
        bankingApi.getCards(),
        bankingApi.getTickets(),
        authApi.loginHistory(),
      ]);
      setProfile(p);
      updateKycStatus(p.kycStatus);
      setKycForm({
        aadhaarNo: p.aadhaarNo || '',
        panNo: p.panNo || '',
        address: p.address || '',
        nomineeName: p.nomineeName || '',
        nomineeRelation: p.nomineeRelation || '',
      });
      setAccounts(accs);
      setTransactions(txs);
      setBeneficiaries(bens);
      setScheduledPayments(sps);
      setLoans(lns);
      setFds(fdList);
      setRds(rdList);
      setCards(cardList);
      setTickets(tktList);
      setLoginHistory(logHist);

      if (accs.length > 0) {
        const firstNo = String(accs[0].accountNo);
        setCashForm((f) => ({ ...f, accountNo: f.accountNo || firstNo }));
        setPinForm((f) => ({ ...f, accountNo: f.accountNo || firstNo }));
      }
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to load banking data.');
    }
  };

  useEffect(() => {
    loadAll();
    const t = setInterval(() => setHighlightIdx((i) => (i + 1) % BANK_HIGHLIGHTS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const applyTxFilters = async () => {
    try {
      const params = {};
      if (txFilterAcc) params.accountNo = txFilterAcc;
      if (txFilterCat) params.category = txFilterCat;
      if (txFromDate) params.fromDate = txFromDate;
      if (txToDate) params.toDate = txToDate;
      const filtered = await bankingApi.getTransactions(params);
      setTransactions(filtered);
    } catch {
      notify('error', 'Could not apply statement filters.');
    }
  };

  const totalBalance = accounts.filter((a) => a.status !== 'CLOSED').reduce((s, a) => s + Number(a.balance), 0);

  const chartData = ['DEPOSIT', 'WITHDRAW', 'TRANSFER_IN', 'TRANSFER_OUT'].map((type) => ({
    type: type.replace('_', ' '),
    total: transactions.filter((t) => t.transactionType === type).reduce((s, t) => s + Number(t.amount), 0),
  }));

  const categoryMap = {};
  transactions
    .filter((t) => ['WITHDRAW', 'TRANSFER_OUT', 'EMI_PAYMENT', 'FD_BOOKING', 'RD_INSTALLMENT'].includes(t.transactionType))
    .forEach((t) => {
      const k = t.category || 'GENERAL';
      categoryMap[k] = (categoryMap[k] || 0) + Number(t.amount);
    });
  const categoryPie = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

  const handleOpenAccount = async (e) => {
    e.preventDefault();
    try {
      await bankingApi.openAccount({
        customerId: profile.customerId,
        ...newAcc,
        initialBalance: Number(newAcc.initialBalance || 0),
      });
      setShowOpenAcc(false);
      setNewAcc({ accountType: 'SAVINGS', branchName: 'Mumbai BKC Branch', initialBalance: '1000', pin: '' });
      notify('success', 'New bank account, UPI ID & virtual debit card created!');
      loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to open account.');
    }
  };

  const handleCashTx = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        accountNo: Number(cashForm.accountNo),
        amount: Number(cashForm.amount),
        pin: cashForm.pin,
        description: cashForm.description,
      };
      const tx = cashForm.mode === 'deposit' ? await bankingApi.deposit(payload) : await bankingApi.withdraw(payload);
      setReceipt(tx);
      setCashForm((f) => ({ ...f, amount: '', pin: '', description: '' }));
      notify('success', `${cashForm.mode === 'deposit' ? 'Deposit' : 'Withdrawal'} successful!`);
      loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Transaction failed.');
    }
  };

  const handleDownloadStatement = async (accountNo, kind) => {
    try {
      const blob = kind === 'csv'
        ? await bankingApi.downloadStatementCsv(accountNo)
        : await bankingApi.downloadStatementPdf(accountNo);
      const mime = kind === 'csv' ? 'text/csv' : 'application/pdf';
      const url = window.URL.createObjectURL(new Blob([blob], { type: mime }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AjeetBank-Statement-${accountNo}.${kind}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      notify('error', `Could not download ${kind.toUpperCase()} statement.`);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium border ${
            banner.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 card-shadow">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Credits</p>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-600 mt-1">
                {hideBalance ? '₹ •••••' : formatINR(
                  transactions
                    .filter((t) => ['DEPOSIT', 'TRANSFER_IN', 'INTEREST_CREDIT', 'LOAN_DISBURSEMENT', 'FD_MATURITY', 'RD_MATURITY'].includes(t.transactionType))
                    .reduce((s, t) => s + Number(t.amount), 0)
                )}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 card-shadow">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Outflows</p>
              <p className="text-lg sm:text-xl font-extrabold text-rose-600 mt-1">
                {hideBalance ? '₹ •••••' : formatINR(
                  transactions
                    .filter((t) => ['WITHDRAW', 'TRANSFER_OUT', 'EMI_PAYMENT', 'FD_BOOKING', 'RD_INSTALLMENT'].includes(t.transactionType))
                    .reduce((s, t) => s + Number(t.amount), 0)
                )}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 card-shadow">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Investments (FD + RD)</p>
              <p className="text-lg sm:text-xl font-extrabold text-bank-700 mt-1">
                {hideBalance ? '₹ •••••' : formatINR(
                  fds.filter((f) => f.status === 'ACTIVE').reduce((s, f) => s + Number(f.principalAmount), 0) +
                  rds.filter((r) => r.status === 'ACTIVE').reduce((s, r) => s + Number(r.totalDeposited), 0)
                )}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 card-shadow">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Loan Balance</p>
              <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                {hideBalance ? '₹ •••••' : formatINR(
                  loans.filter((l) => l.status === 'ACTIVE').reduce((s, l) => s + Number(l.remainingBalance), 0)
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-gradient-to-br from-bank-950 via-bank-700 to-indigo-800 text-white rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs uppercase tracking-wider text-blue-200">Total Liquid Balance</p>
                    <button onClick={() => setHideBalance(!hideBalance)} className="text-blue-200 hover:text-white">
                      {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <h3 className="text-3xl sm:text-4xl font-bold mt-1">
                    {hideBalance ? '₹ ••••••••' : formatINR(totalBalance)}
                  </h3>
                  <p className="text-xs text-blue-100 mt-1">
                    {accounts.length} Account(s) • {fds.filter((f) => f.status === 'ACTIVE').length} FD(s) • {rds.filter((r) => r.status === 'ACTIVE').length} RD(s) • KYC: <strong>{profile?.kycStatus}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setShowOpenAcc(true)}
                  className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Open Account
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-6">
                <button onClick={() => setActiveTab('transfer')} className="bg-white/10 hover:bg-white/20 rounded-xl p-3 text-left transition">
                  <ArrowLeftRight className="w-4 h-4 text-amber-300 mb-1" />
                  <p className="text-xs font-semibold">Transfer</p>
                </button>
                <button onClick={() => setActiveTab('transfer')} className="bg-white/10 hover:bg-white/20 rounded-xl p-3 text-left transition">
                  <QrCode className="w-4 h-4 text-cyan-300 mb-1" />
                  <p className="text-xs font-semibold">UPI & QR</p>
                </button>
                <button onClick={() => setActiveTab('cash')} className="bg-white/10 hover:bg-white/20 rounded-xl p-3 text-left transition">
                  <ArrowDownLeft className="w-4 h-4 text-emerald-300 mb-1" />
                  <p className="text-xs font-semibold">Cash Txn</p>
                </button>
                <button onClick={() => setActiveTab('support')} className="bg-white/10 hover:bg-white/20 rounded-xl p-3 text-left transition">
                  <LifeBuoy className="w-4 h-4 text-pink-300 mb-1" />
                  <p className="text-xs font-semibold">Cheque / Help</p>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 card-shadow">
              <h4 className="text-sm font-bold text-slate-800 mb-2">Cashflow & Outflow Mix</h4>
              <div className="grid grid-cols-2 gap-2 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="type" tick={{ fontSize: 9 }} />
                    <YAxis hide />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar dataKey="total" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height="100%">
                  {categoryPie.length > 0 ? (
                    <PieChart>
                      <Pie data={categoryPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={28} outerRadius={52}>
                        {categoryPie.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatINR(v)} />
                    </PieChart>
                  ) : (
                    <div className="flex items-center justify-center text-[11px] text-slate-400">No outflow data yet</div>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Accounts Horizontal Slider */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">My Bank Accounts</h4>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => accSliderRef.current?.scrollBy({ left: -340, behavior: 'smooth' })}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
                  aria-label="Slide accounts left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => accSliderRef.current?.scrollBy({ left: 340, behavior: 'smooth' })}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
                  aria-label="Slide accounts right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div
              ref={accSliderRef}
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2"
            >
              {accounts.map((acc) => (
                <div key={acc.accountNo} className="snap-start shrink-0 w-[300px] sm:w-[335px] bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-blue-50 text-bank-700">
                        {acc.accountType}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {acc.pinLocked && <StatusBadge value="BLOCKED" />}
                        <StatusBadge value={acc.status} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <p className="font-mono text-sm font-semibold text-slate-700">{acc.accountNo}</p>
                      <button onClick={() => copyText(`acc-${acc.accountNo}`, acc.accountNo)} className="text-slate-400 hover:text-bank-700">
                        {copiedId === `acc-${acc.accountNo}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <p className="text-2xl font-bold text-slate-900 mt-2">
                      {hideBalance ? '₹ ••••••' : formatINR(acc.balance)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{acc.branchName} • IFSC: {acc.ifscCode}</p>
                    {acc.upiId && (
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-mono text-indigo-600">
                        <span>UPI: {acc.upiId}</span>
                        <button onClick={() => copyText(`upi-${acc.accountNo}`, acc.upiId)} className="hover:text-indigo-900">
                          {copiedId === `upi-${acc.accountNo}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => handleDownloadStatement(acc.accountNo, 'pdf')}
                      className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button onClick={() => handleDownloadStatement(acc.accountNo, 'csv')}
                      className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700">
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sliding Offers & Highlights Banner */}
          <div className={`rounded-2xl p-5 text-white bg-gradient-to-r ${BANK_HIGHLIGHTS[highlightIdx].gradient} shadow-lg flex flex-wrap items-center justify-between gap-4 transition-all duration-500`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <p className="font-bold text-sm sm:text-base">{BANK_HIGHLIGHTS[highlightIdx].title}</p>
                <p className="text-xs text-white/85">{BANK_HIGHLIGHTS[highlightIdx].sub}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setHighlightIdx((i) => (i - 1 + BANK_HIGHLIGHTS.length) % BANK_HIGHLIGHTS.length)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveTab(BANK_HIGHLIGHTS[highlightIdx].tab)}
                className="px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition"
              >
                {BANK_HIGHLIGHTS[highlightIdx].action}
              </button>
              <button
                onClick={() => setHighlightIdx((i) => (i + 1) % BANK_HIGHLIGHTS.length)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-slate-800">Recent Transactions</h4>
              <button onClick={() => setActiveTab('transactions')} className="text-xs font-semibold text-bank-600 hover:underline">
                View Full Statement
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {transactions.slice(0, 6).map((tx) => (
                <div key={tx.transactionId} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      ['DEPOSIT', 'TRANSFER_IN', 'INTEREST_CREDIT', 'LOAN_DISBURSEMENT', 'FD_MATURITY', 'RD_MATURITY'].includes(tx.transactionType)
                        ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                    }`}>
                      {['DEPOSIT', 'TRANSFER_IN', 'INTEREST_CREDIT', 'LOAN_DISBURSEMENT', 'FD_MATURITY', 'RD_MATURITY'].includes(tx.transactionType)
                        ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{tx.transactionType} <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 ml-1">{tx.category}</span></p>
                      <p className="text-xs text-slate-500">{tx.description} • {tx.referenceNo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${
                      ['DEPOSIT', 'TRANSFER_IN', 'INTEREST_CREDIT', 'LOAN_DISBURSEMENT', 'FD_MATURITY', 'RD_MATURITY'].includes(tx.transactionType)
                        ? 'text-emerald-600' : 'text-slate-900'
                    }`}>
                      {['DEPOSIT', 'TRANSFER_IN', 'INTEREST_CREDIT', 'LOAN_DISBURSEMENT', 'FD_MATURITY', 'RD_MATURITY'].includes(tx.transactionType) ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </p>
                    <button onClick={() => setReceipt(tx)} className="text-[11px] text-bank-600 hover:underline">Receipt</button>
                  </div>
                </div>
              ))}
              {transactions.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No transactions yet.</p>}
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER, UPI & AUTO-PAY TAB */}
      {activeTab === 'transfer' && (
        <TransferHub
          accounts={accounts}
          beneficiaries={beneficiaries}
          scheduledPayments={scheduledPayments}
          notify={notify}
          onSuccessReceipt={setReceipt}
          onReload={loadAll}
        />
      )}

      {/* DEPOSIT / WITHDRAW TAB */}
      {activeTab === 'cash' && (
        <div className="max-w-xl bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4">
          <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setCashForm({ ...cashForm, mode: 'deposit' })}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold ${cashForm.mode === 'deposit' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>
              Deposit Money
            </button>
            <button type="button" onClick={() => setCashForm({ ...cashForm, mode: 'withdraw' })}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold ${cashForm.mode === 'withdraw' ? 'bg-rose-600 text-white' : 'text-slate-600'}`}>
              Withdraw Money
            </button>
          </div>
          <form onSubmit={handleCashTx} className="space-y-4">
            <select required value={cashForm.accountNo} onChange={(e) => setCashForm({ ...cashForm, accountNo: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
              {accounts.filter((a) => a.status === 'ACTIVE').map((a) => (
                <option key={a.accountNo} value={a.accountNo}>{a.accountNo} ({a.accountType}) — {formatINR(a.balance)}</option>
              ))}
            </select>
            <input required type="number" min="1" step="0.01" placeholder="Amount (₹)" value={cashForm.amount}
              onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {cashForm.mode === 'withdraw' && (
              <input required type="password" pattern="\d{4}" maxLength={4} placeholder="4-Digit Account PIN" value={cashForm.pin}
                onChange={(e) => setCashForm({ ...cashForm, pin: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            )}
            <input placeholder="Description" value={cashForm.description}
              onChange={(e) => setCashForm({ ...cashForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <button type="submit"
              className={`w-full py-3 rounded-xl text-white font-semibold text-sm ${cashForm.mode === 'deposit' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
              {cashForm.mode === 'deposit' ? 'Deposit Funds' : 'Withdraw Funds'}
            </button>
          </form>
        </div>
      )}

      {/* STATEMENTS TAB (DATE RANGE + CATEGORY + PDF/CSV) */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select value={txFilterAcc} onChange={(e) => setTxFilterAcc(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs">
                <option value="">All Accounts</option>
                {accounts.map((a) => <option key={a.accountNo} value={a.accountNo}>{a.accountNo}</option>)}
              </select>
              <select value={txFilterCat} onChange={(e) => setTxFilterCat(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs">
                <option value="">All Categories</option>
                <option value="TRANSFER">TRANSFER</option>
                <option value="UPI">UPI</option>
                <option value="CASH">CASH</option>
                <option value="EMI">EMI</option>
                <option value="INVESTMENT">INVESTMENT</option>
                <option value="BILLS">BILLS</option>
                <option value="AUTO_PAY">AUTO_PAY</option>
              </select>
              <input type="date" value={txFromDate} onChange={(e) => setTxFromDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input type="date" value={txToDate} onChange={(e) => setTxToDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <button onClick={applyTxFilters} className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">Apply</button>
            </div>
            {accounts.length > 0 && (
              <div className="flex gap-2">
                <button onClick={() => handleDownloadStatement(txFilterAcc || accounts[0].accountNo, 'pdf')}
                  className="flex items-center gap-1.5 bg-bank-700 hover:bg-bank-900 text-white px-3.5 py-2 rounded-xl text-xs font-semibold">
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
                <button onClick={() => handleDownloadStatement(txFilterAcc || accounts[0].accountNo, 'csv')}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold">
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref No</th>
                  <th className="px-5 py-3">Account</th>
                  <th className="px-5 py-3">Type / Category</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Bal After</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.transactionId} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs">{t.referenceNo}</td>
                    <td className="px-5 py-3 font-mono text-xs">{t.accountNo}</td>
                    <td className="px-5 py-3 text-xs">
                      <span className="font-semibold">{t.transactionType}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px]">{t.category}</span>
                    </td>
                    <td className="px-5 py-3 font-bold">{formatINR(t.amount)}</td>
                    <td className="px-5 py-3 text-slate-600">{formatINR(t.balanceAfter)}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{new Date(t.transactionTime).toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => setReceipt(t)} className="text-bank-600 hover:underline text-xs font-semibold flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LOANS, INVESTMENTS (FD/RD), CARDS, SUPPORT */}
      {['loans', 'fds', 'cards', 'support'].includes(activeTab) && (
        <WealthAndSupport
          mode={activeTab}
          accounts={accounts}
          loans={loans}
          fds={fds}
          rds={rds}
          cards={cards}
          tickets={tickets}
          notify={notify}
          onReload={loadAll}
        />
      )}

      {/* SECURITY & PROFILE TAB */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-5">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-3 text-sm">
                <h4 className="font-bold text-slate-800 flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-600" /> Customer Profile & KYC</h4>
                {profile && (
                  <div className="divide-y divide-slate-100">
                    <div className="py-2 flex justify-between"><span className="text-slate-500">Customer ID</span><strong>#{profile.customerId}</strong></div>
                    <div className="py-2 flex justify-between"><span className="text-slate-500">Full Name</span><strong>{profile.name}</strong></div>
                    <div className="py-2 flex justify-between"><span className="text-slate-500">Email</span><span>{profile.email}</span></div>
                    <div className="py-2 flex justify-between"><span className="text-slate-500">Phone</span><span>{profile.phone}</span></div>
                    <div className="py-2 flex justify-between"><span className="text-slate-500">PAN / Aadhaar</span><span>{profile.panNo} / ••••{profile.aadhaarNo.slice(-4)}</span></div>
                    <div className="py-2 flex justify-between"><span className="text-slate-500">KYC Status</span><StatusBadge value={profile.kycStatus} /></div>
                  </div>
                )}
              </div>

              {profile && profile.kycStatus !== 'VERIFIED' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const updated = await bankingApi.submitKyc({
                        ...kycForm,
                        panNo: kycForm.panNo.toUpperCase(),
                        instantEkyc: true,
                      });
                      setProfile(updated);
                      updateKycStatus(updated.kycStatus);
                      notify('success', 'Instant e-KYC verified successfully!');
                    } catch (err) {
                      notify('error', err.response?.data?.message || 'KYC verification failed.');
                    }
                  }}
                  className="bg-white rounded-2xl p-6 border border-amber-200 card-shadow space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-800">Complete Your e-KYC Verification</h4>
                    <StatusBadge value={profile.kycStatus} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <input required pattern="\d{12}" value={kycForm.aadhaarNo}
                      onChange={(e) => setKycForm({ ...kycForm, aadhaarNo: e.target.value })}
                      placeholder="12-digit Aadhaar" className="px-3 py-2 rounded-xl border border-slate-300" />
                    <input required value={kycForm.panNo}
                      onChange={(e) => setKycForm({ ...kycForm, panNo: e.target.value })}
                      placeholder="PAN" className="px-3 py-2 rounded-xl border border-slate-300 uppercase" />
                  </div>
                  <input required value={kycForm.address}
                    onChange={(e) => setKycForm({ ...kycForm, address: e.target.value })}
                    placeholder="Residential Address" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl text-xs font-semibold">
                      Verify Instantly via e-KYC
                    </button>
                    <button type="button" onClick={async () => {
                      try {
                        const updated = await bankingApi.submitKyc({ ...kycForm, panNo: kycForm.panNo.toUpperCase(), instantEkyc: false });
                        setProfile(updated);
                        updateKycStatus(updated.kycStatus);
                        notify('success', 'KYC submitted for Branch Manager review!');
                      } catch (err) { notify('error', err.response?.data?.message || 'Could not submit KYC.'); }
                    }} className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700">
                      Submit for Branch Review
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await bankingApi.changePin({ accountNo: Number(pinForm.accountNo), currentPin: pinForm.currentPin, newPin: pinForm.newPin });
                    setPinForm((f) => ({ ...f, currentPin: '', newPin: '' }));
                    notify('success', '4-digit Account PIN updated!');
                  } catch (err) { notify('error', err.response?.data?.message || 'PIN update failed.'); }
                }}
                className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-3"
              >
                <h4 className="font-bold text-sm text-slate-800">Change 4-Digit Account PIN</h4>
                <select value={pinForm.accountNo} onChange={(e) => setPinForm({ ...pinForm, accountNo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  {accounts.map((a) => <option key={a.accountNo} value={a.accountNo}>{a.accountNo} ({a.accountType})</option>)}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input required type="password" pattern="\d{4}" maxLength={4} placeholder="Current PIN" value={pinForm.currentPin}
                    onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  <input required type="password" pattern="\d{4}" maxLength={4} placeholder="New 4-digit PIN" value={pinForm.newPin}
                    onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <button type="submit" className="bg-bank-700 text-white px-4 py-2 rounded-xl text-xs font-semibold">Update PIN</button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await authApi.changePassword(pwdForm);
                    setPwdForm({ currentPassword: '', newPassword: '' });
                    notify('success', 'Login password changed!');
                  } catch (err) { notify('error', err.response?.data?.message || 'Password update failed.'); }
                }}
                className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-3"
              >
                <h4 className="font-bold text-sm text-slate-800">Change Portal Password</h4>
                <input required type="password" placeholder="Current Password" value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <input required type="password" minLength={6} placeholder="New Password (min 6 chars)" value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <button type="submit" className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold">Update Password</button>
              </form>
            </div>
          </div>

          {/* Login Activity History */}
          <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <HistoryIcon className="w-4 h-4 text-bank-600" />
              <h4 className="font-bold text-sm text-slate-800">Recent Login Activity</h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Date & Time</th>
                    <th className="px-5 py-2.5">IP Address</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loginHistory.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-2.5">{new Date(item.loginTime).toLocaleString()}</td>
                      <td className="px-5 py-2.5 font-mono">{item.ipAddress}</td>
                      <td className="px-5 py-2.5"><StatusBadge value={item.status === 'SUCCESS' ? 'SUCCESS' : 'REJECTED'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* OPEN ADDITIONAL ACCOUNT MODAL */}
      {showOpenAcc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleOpenAccount} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-slate-800">Open Additional Account</h3>
            <select value={newAcc.accountType} onChange={(e) => setNewAcc({ ...newAcc, accountType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
              <option value="SAVINGS">SAVINGS (4.0% p.a.)</option>
              <option value="SALARY">SALARY (4.5% p.a.)</option>
              <option value="CURRENT">CURRENT (0.5% p.a.)</option>
            </select>
            <input required placeholder="Branch Name" value={newAcc.branchName}
              onChange={(e) => setNewAcc({ ...newAcc, branchName: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <input required type="number" min="0" placeholder="Initial Deposit (₹)" value={newAcc.initialBalance}
              onChange={(e) => setNewAcc({ ...newAcc, initialBalance: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <input required type="password" pattern="\d{4}" maxLength={4} placeholder="4-Digit PIN" value={newAcc.pin}
              onChange={(e) => setNewAcc({ ...newAcc, pin: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-bank-700 text-white py-2.5 rounded-xl font-semibold text-sm">Create Account</button>
              <button type="button" onClick={() => setShowOpenAcc(false)} className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal transaction={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
