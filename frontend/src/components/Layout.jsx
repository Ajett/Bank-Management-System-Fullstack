import React, { useEffect, useState } from 'react';
import {
  Landmark, LayoutDashboard, ArrowLeftRight, Wallet, History, CreditCard,
  PiggyBank, HandCoins, ShieldCheck, Users, FileCheck2, LogOut, Menu, X,
  ClipboardList, Bell, AlertTriangle, LifeBuoy, CheckCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bankingApi } from '../api/client';
import AiChatbotWidget from './AiChatbotWidget';
import ThemeToggle from './ThemeToggle';
import BankLogo from './BankLogo';

export default function Layout({ activeTab, setActiveTab, children }) {
  const { user, logout, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const data = await bankingApi.getNotifications();
      setNotifs(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {}
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [activeTab]);

  const navSections = isAdmin
    ? [
        {
          section: 'Operations',
          items: [
            { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard },
            { id: 'customers', label: 'Customers & KYC', icon: Users },
            { id: 'accounts', label: 'Bank Accounts', icon: Wallet },
            { id: 'loans', label: 'Loan Approvals', icon: HandCoins },
          ],
        },
        {
          section: 'Risk & Compliance',
          items: [
            { id: 'fraud', label: 'Fraud Alerts', icon: AlertTriangle },
            { id: 'tickets', label: 'Support Desk', icon: LifeBuoy },
            { id: 'transactions', label: 'Ledger & Statements', icon: History },
            { id: 'audit', label: 'Compliance Audit', icon: ClipboardList },
          ],
        },
      ]
    : [
        {
          section: 'Core Banking',
          items: [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'transfer', label: 'Transfer, UPI & Auto-Pay', icon: ArrowLeftRight },
            { id: 'cash', label: 'Deposit / Withdraw', icon: Wallet },
            { id: 'transactions', label: 'Statements', icon: History },
          ],
        },
        {
          section: 'Wealth & Credit',
          items: [
            { id: 'loans', label: 'Loans & EMI', icon: HandCoins },
            { id: 'fds', label: 'Investments (FD & RD)', icon: PiggyBank },
            { id: 'cards', label: 'Debit Cards', icon: CreditCard },
          ],
        },
        {
          section: 'Account & Help',
          items: [
            { id: 'support', label: 'Support & Requests', icon: LifeBuoy },
            { id: 'security', label: 'Profile & Security', icon: ShieldCheck },
          ],
        },
      ];

  const allNavItems = navSections.flatMap((s) => s.items);

  const handleNav = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 w-64 bg-bank-950 text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <BankLogo size={38} lightText subtitle="Core Digital Banking" />
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-5 overflow-y-auto">
          {navSections.map((group) => (
            <div key={group.section} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {group.section}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? 'bg-gradient-to-r from-bank-600 to-indigo-600 text-white shadow-md shadow-blue-900/40'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="bg-white/5 rounded-xl p-3 mb-3">
            <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.username}</p>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                {user?.role}
              </span>
              {!isAdmin && (
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                  user?.kycStatus === 'VERIFIED'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                }`}>
                  KYC: {user?.kycStatus}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-sm font-medium transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5 text-slate-700" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-800 leading-tight">
                {allNavItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
              </h2>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Welcome back, {user?.fullName} • {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!isAdmin && activeTab !== 'transfer' && (
              <button
                onClick={() => handleNav('transfer')}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-bank-700 hover:bg-bank-900 text-white text-xs font-semibold shadow-sm transition"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Quick Transfer
              </button>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium border border-emerald-200 dark:border-emerald-800">
              <FileCheck2 className="w-3.5 h-3.5" /> 256-Bit Encrypted
            </span>

            <ThemeToggle />

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) loadNotifications(); }}
                className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <span className="font-bold text-xs text-slate-800">Banking Alerts ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={async () => { await bankingApi.markAllNotificationsRead(); loadNotifications(); }}
                        className="text-[11px] font-semibold text-bank-700 hover:underline flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifs.map((n) => (
                      <div
                        key={n.id}
                        onClick={async () => { if (!n.read) { await bankingApi.markNotificationRead(n.id); loadNotifications(); } }}
                        className={`p-3.5 cursor-pointer hover:bg-slate-50 transition ${!n.read ? 'bg-blue-50/50' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-bank-600" />}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    ))}
                    {notifs.length === 0 && <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <AiChatbotWidget onNavigateTab={setActiveTab} />
    </div>
  );
}
