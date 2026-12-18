import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Landmark, ShieldCheck, Bot, CreditCard, ArrowLeft, UserPlus, LogIn, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import BankLogo from '../components/BankLogo';

export default function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });

  const demoAccounts = [
    { label: 'Rahul (Customer)', role: 'PIN: 1234', username: 'rahul@ajeetbank.com', password: 'Rahul@123', badge: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
    { label: 'Priya (Customer)', role: 'PIN: 4321', username: 'priya@ajeetbank.com', password: 'Priya@123', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
    { label: 'Bank Admin', role: 'Manager', username: 'admin@ajeetbank.com', password: 'Admin@123', badge: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100' },
  ];

  const performLogin = async (username, password, fallbackMsg) => {
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || fallbackMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (account) => {
    if (loading) return;
    setLoginForm({ username: account.username, password: account.password });
    performLogin(account.username, account.password, 'Demo login failed. Make sure the backend server is running.');
  };

  const handleLogin = (e) => {
    e.preventDefault();
    performLogin(loginForm.username, loginForm.password, 'Invalid email or password. Please try again.');
  };
  const [regForm, setRegForm] = useState({
    name: '',
    fatherName: '',
    dob: '',
    email: '',
    phone: '',
    address: '',
    aadhaarNo: '',
    panNo: '',
    nomineeName: '',
    nomineeRelation: '',
    password: '',
    initialPin: '',
    accountType: 'SAVINGS',
    branchName: 'New Delhi Main Branch',
    initialDeposit: '5000',
  });

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        ...regForm,
        panNo: regForm.panNo.toUpperCase(),
        initialDeposit: Number(regForm.initialDeposit || 0),
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-bank-950 via-bank-900 to-indigo-950 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Left Branding Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-bank-900 via-bank-700 to-indigo-800 text-white p-8 flex flex-col justify-between">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-blue-200 hover:text-white mb-6 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Ajeet Bank Home
            </Link>

            <div className="mb-8">
              <BankLogo size={44} lightText subtitle="Personal & Corporate NetBanking" />
            </div>

            <h2 className="text-2xl font-bold leading-snug mb-3">
              Welcome to Secure Digital Banking
            </h2>
            <p className="text-sm text-blue-100/80 mb-8">
              Manage your accounts, instant fund transfers, fixed deposits, loans, and virtual cards anytime, anywhere.
            </p>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">PIN-Protected Transfers & KYC</p>
                  <p className="text-xs text-blue-100/75">Every transaction is protected with 256-bit SSL encryption and your 4-digit PIN.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CreditCard className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Loans, FDs & Instant Statements</p>
                  <p className="text-xs text-blue-100/75">Apply for loans, book fixed deposits, and download official PDF statements.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Bot className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">24×7 AI Banking Assistant</p>
                  <p className="text-xs text-blue-100/75">Get instant answers on balances, recent activity, and EMI plans.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 flex items-center gap-2 text-xs text-blue-100/80">
            <Lock className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Never share your password, PIN, or OTP with anyone.</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2 mb-6">
            <div className="flex-1 flex gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-white text-bank-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <LogIn className="w-4 h-4" /> Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-white text-bank-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <UserPlus className="w-4 h-4" /> Open New Account
              </button>
            </div>
            <ThemeToggle />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Registered Email ID</label>
                <input
                  type="email"
                  required
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder="Enter your email address"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-bank-600 focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 focus:ring-2 focus:ring-bank-600 focus:outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-bank-700 hover:bg-bank-900 text-white py-3 rounded-xl font-semibold text-sm transition disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In to NetBanking'}
              </button>

              <div className="pt-3 border-t border-slate-200">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Instant 1-Click Demo Login
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc)}
                      className={`px-3 py-2 rounded-xl border text-left transition disabled:opacity-60 ${acc.badge}`}
                    >
                      <span className="block text-xs font-bold leading-tight">{acc.label}</span>
                      <span className="block text-[10px] opacity-80 mt-0.5">{acc.role}</span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-center text-xs text-slate-500 pt-2">
                New to Ajeet Bank?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  className="text-bank-700 font-semibold hover:underline"
                >
                  Open a digital account in 2 minutes
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input required placeholder="Full legal name" value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Father's Name</label>
                <input placeholder="Father's name" value={regForm.fatherName}
                  onChange={(e) => setRegForm({ ...regForm, fatherName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth (18+) *</label>
                <input type="date" required value={regForm.dob}
                  onChange={(e) => setRegForm({ ...regForm, dob: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input type="email" required placeholder="you@example.com" value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone (10 digits) *</label>
                <input required pattern="\d{10}" placeholder="10-digit mobile number" value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Aadhaar (12 digits) *</label>
                <input required pattern="\d{12}" placeholder="12-digit Aadhaar number" value={regForm.aadhaarNo}
                  onChange={(e) => setRegForm({ ...regForm, aadhaarNo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">PAN *</label>
                <input required placeholder="ABCDE1234F" value={regForm.panNo}
                  onChange={(e) => setRegForm({ ...regForm, panNo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 uppercase" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Account Type *</label>
                <select value={regForm.accountType}
                  onChange={(e) => setRegForm({ ...regForm, accountType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300">
                  <option value="SAVINGS">SAVINGS (4.0% p.a.)</option>
                  <option value="SALARY">SALARY (4.5% p.a.)</option>
                  <option value="CURRENT">CURRENT (0.5% p.a.)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Address *</label>
                <input required placeholder="Full residential address" value={regForm.address}
                  onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nominee Name</label>
                <input placeholder="Nominee name" value={regForm.nomineeName}
                  onChange={(e) => setRegForm({ ...regForm, nomineeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nominee Relation</label>
                <input placeholder="Mother / Father / Spouse" value={regForm.nomineeRelation}
                  onChange={(e) => setRegForm({ ...regForm, nomineeRelation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Deposit (₹)</label>
                <input type="number" min="0" value={regForm.initialDeposit}
                  onChange={(e) => setRegForm({ ...regForm, initialDeposit: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">4-Digit ATM/Txn PIN *</label>
                <input type="password" required pattern="\d{4}" maxLength={4} placeholder="4-digit PIN" value={regForm.initialPin}
                  onChange={(e) => setRegForm({ ...regForm, initialPin: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">NetBanking Password (min 6 chars) *</label>
                <input type="password" required minLength={6} placeholder="Create strong password" value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60"
                >
                  {loading ? 'Opening Account...' : 'Open Digital Bank Account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
