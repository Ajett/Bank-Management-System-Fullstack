import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeftRight, QrCode, Users, CalendarClock, Trash2, Copy, Check, ShieldAlert, Send, Pause, Play
} from 'lucide-react';
import { bankingApi } from '../api/client';
import StatusBadge, { formatINR } from './StatusBadge';

export default function TransferHub({
  accounts, beneficiaries, scheduledPayments, notify, onSuccessReceipt, onReload
}) {
  const [subTab, setSubTab] = useState('transfer');
  const activeAccounts = accounts.filter((a) => a.status === 'ACTIVE');
  const firstAcc = activeAccounts[0]?.accountNo ? String(activeAccounts[0].accountNo) : '';

  const [transferForm, setTransferForm] = useState({
    fromAccountNo: firstAcc, toAccountNo: '', amount: '', pin: '', description: '', category: 'TRANSFER', otp: ''
  });
  const [otpPreview, setOtpPreview] = useState(null);

  const [upiForm, setUpiForm] = useState({
    fromAccountNo: firstAcc, recipientUpiId: '', amount: '', pin: '', description: ''
  });
  const [upiLookup, setUpiLookup] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [benForm, setBenForm] = useState({
    beneficiaryName: '', accountNo: '', ifscCode: 'AJBK0001001', bankName: 'Ajeet Bank', nickname: ''
  });

  const [spForm, setSpForm] = useState({
    fromAccountNo: firstAcc, toAccountNo: '', beneficiaryName: '', amount: '',
    frequency: 'MONTHLY', nextExecutionDate: new Date().toISOString().split('T')[0], description: ''
  });

  const selectedSourceAcc = activeAccounts.find((a) => String(a.accountNo) === String(transferForm.fromAccountNo)) || activeAccounts[0];
  const selectedUpiAcc = activeAccounts.find((a) => String(a.accountNo) === String(upiForm.fromAccountNo)) || activeAccounts[0];
  const needsOtp = Number(transferForm.amount || 0) >= 25000;

  const handleRequestOtp = async () => {
    try {
      const res = await bankingApi.requestOtp('TRANSFER');
      setOtpPreview(res.otp);
      notify('success', `Verification OTP sent: ${res.otp} (valid 5 mins)`);
    } catch (err) {
      notify('error', err.response?.data?.message || 'Could not generate OTP.');
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      const tx = await bankingApi.transfer({
        fromAccountNo: Number(transferForm.fromAccountNo || firstAcc),
        toAccountNo: Number(transferForm.toAccountNo),
        amount: Number(transferForm.amount),
        pin: transferForm.pin,
        description: transferForm.description,
        category: transferForm.category,
        otp: needsOtp ? transferForm.otp : undefined,
      });
      setOtpPreview(null);
      setTransferForm((f) => ({ ...f, amount: '', pin: '', description: '', otp: '' }));
      onSuccessReceipt(tx);
      notify('success', 'Fund transfer completed!');
      onReload();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Transfer failed.');
    }
  };

  const handleUpiLookup = async () => {
    if (!upiForm.recipientUpiId.trim()) return;
    try {
      const info = await bankingApi.lookupUpi(upiForm.recipientUpiId);
      setUpiLookup(info);
    } catch (err) {
      setUpiLookup(null);
      notify('error', err.response?.data?.message || 'UPI ID not found.');
    }
  };

  const handleUpiPay = async (e) => {
    e.preventDefault();
    try {
      const tx = await bankingApi.upiPay({
        fromAccountNo: Number(upiForm.fromAccountNo || firstAcc),
        recipientUpiId: upiForm.recipientUpiId,
        amount: Number(upiForm.amount),
        pin: upiForm.pin,
        description: upiForm.description,
      });
      setUpiForm((f) => ({ ...f, amount: '', pin: '', description: '' }));
      setUpiLookup(null);
      onSuccessReceipt(tx);
      notify('success', 'UPI payment sent!');
      onReload();
    } catch (err) {
      notify('error', err.response?.data?.message || 'UPI payment failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit card-shadow">
        {[
          { id: 'transfer', label: 'Account Transfer', icon: ArrowLeftRight },
          { id: 'upi', label: 'UPI & QR Pay', icon: QrCode },
          { id: 'beneficiaries', label: 'Saved Payees', icon: Users },
          { id: 'autopay', label: 'Auto-Pay Rules', icon: CalendarClock },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                subTab === t.id ? 'bg-bank-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ACCOUNT TRANSFER */}
      {subTab === 'transfer' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleTransfer} className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">NEFT / IMPS Fund Transfer</h3>
              {selectedSourceAcc && (
                <span className="text-xs text-slate-500">
                  Daily Limit: <strong className="text-slate-800">{formatINR(selectedSourceAcc.dailyTransferLimit)}</strong>
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">From Account</label>
              <select required value={transferForm.fromAccountNo || firstAcc}
                onChange={(e) => setTransferForm({ ...transferForm, fromAccountNo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                {activeAccounts.map((a) => (
                  <option key={a.accountNo} value={a.accountNo}>
                    {a.accountNo} ({a.accountType}) — {formatINR(a.balance)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient Account No</label>
                <input required type="number" placeholder="100000000003" value={transferForm.toAccountNo}
                  onChange={(e) => setTransferForm({ ...transferForm, toAccountNo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Spend Category</label>
                <select value={transferForm.category}
                  onChange={(e) => setTransferForm({ ...transferForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                  <option value="TRANSFER">General Transfer</option>
                  <option value="BILLS">Bills & Utilities</option>
                  <option value="RENT">Rent & Housing</option>
                  <option value="SHOPPING">Shopping</option>
                  <option value="FAMILY">Family & Friends</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (₹)</label>
                <input required type="number" min="1" step="0.01" placeholder="2500" value={transferForm.amount}
                  onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">4-Digit PIN</label>
                <input required type="password" pattern="\d{4}" maxLength={4} placeholder="••••" value={transferForm.pin}
                  onChange={(e) => setTransferForm({ ...transferForm, pin: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>

            {needsOtp && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" /> High-Value Transfer (₹25,000+) OTP Required
                  </span>
                  <button type="button" onClick={handleRequestOtp}
                    className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold">
                    Send OTP
                  </button>
                </div>
                {otpPreview && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                    SMS Verification Code: <strong className="font-mono tracking-widest">{otpPreview}</strong>
                  </p>
                )}
                <input required pattern="\d{6}" maxLength={6} placeholder="Enter 6-digit OTP" value={transferForm.otp}
                  onChange={(e) => setTransferForm({ ...transferForm, otp: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm font-mono" />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
              <input placeholder="Rent / Invoice / Family" value={transferForm.description}
                onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>

            <button type="submit" className="w-full bg-bank-700 hover:bg-bank-900 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition">
              <Send className="w-4 h-4" /> Confirm & Transfer Money
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 card-shadow h-fit">
            <h4 className="font-bold text-sm text-slate-800 mb-3">Quick Payees (Click to Fill)</h4>
            <div className="space-y-2">
              {beneficiaries.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setTransferForm((f) => ({ ...f, toAccountNo: String(b.accountNo) }))}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-bank-500 hover:bg-blue-50/40 transition flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{b.beneficiaryName} {b.nickname ? `(${b.nickname})` : ''}</p>
                    <p className="text-xs font-mono text-slate-500">{b.accountNo} • {b.ifscCode}</p>
                  </div>
                  <span className="text-xs font-semibold text-bank-700">Select</span>
                </button>
              ))}
              {beneficiaries.length === 0 && <p className="text-xs text-slate-500">No saved payees yet. Add one in Saved Payees.</p>}
            </div>
          </div>
        </div>
      )}

      {/* UPI & QR PAY */}
      {subTab === 'upi' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleUpiPay} className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-bank-700" /> Instant UPI Payment
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pay From Account</label>
              <select value={upiForm.fromAccountNo || firstAcc}
                onChange={(e) => setUpiForm({ ...upiForm, fromAccountNo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                {activeAccounts.map((a) => (
                  <option key={a.accountNo} value={a.accountNo}>{a.accountNo} ({a.upiId}) — {formatINR(a.balance)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient UPI ID</label>
              <div className="flex gap-2">
                <input required placeholder="priyaverma.0003@ajeetbank" value={upiForm.recipientUpiId}
                  onChange={(e) => { setUpiForm({ ...upiForm, recipientUpiId: e.target.value }); setUpiLookup(null); }}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <button type="button" onClick={handleUpiLookup}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
                  Verify UPI
                </button>
              </div>
              {upiLookup && (
                <p className="mt-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  Verified: <strong>{upiLookup.recipientName}</strong> ({upiLookup.maskedAccount} • {upiLookup.bankName})
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input required type="number" min="1" step="0.01" placeholder="Amount (₹)" value={upiForm.amount}
                onChange={(e) => setUpiForm({ ...upiForm, amount: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <input required type="password" pattern="\d{4}" maxLength={4} placeholder="4-Digit PIN" value={upiForm.pin}
                onChange={(e) => setUpiForm({ ...upiForm, pin: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>

            <input placeholder="UPI Note (Coffee / Dinner / Rent)" value={upiForm.description}
              onChange={(e) => setUpiForm({ ...upiForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />

            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold text-sm">
              Pay Now via UPI
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 card-shadow flex flex-col items-center justify-center text-center space-y-4">
            <h4 className="font-bold text-sm text-slate-800">Receive Money via Your Ajeet Bank QR</h4>
            {selectedUpiAcc?.upiId && (
              <>
                <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-inner">
                  <QRCodeSVG value={`upi://pay?pa=${selectedUpiAcc.upiId}&pn=${encodeURIComponent(selectedUpiAcc.customerName)}&cu=INR`} size={170} />
                </div>
                <div className="flex items-center gap-2 bg-slate-100 px-3.5 py-2 rounded-xl text-xs font-mono">
                  <span>{selectedUpiAcc.upiId}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedUpiAcc.upiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className="text-bank-700 hover:text-bank-900"
                  >
                    {copiedUpi ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500">Share this UPI ID or QR code to receive instant transfers.</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* SAVED BENEFICIARIES */}
      {subTab === 'beneficiaries' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-2.5">
            <h4 className="font-bold text-sm text-slate-800 mb-2">Saved Beneficiaries</h4>
            {beneficiaries.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{b.beneficiaryName} {b.nickname ? `(${b.nickname})` : ''}</p>
                  <p className="text-xs font-mono text-slate-500">{b.accountNo} • {b.ifscCode} • {b.bankName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => { setTransferForm((f) => ({ ...f, toAccountNo: String(b.accountNo) })); setSubTab('transfer'); }}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-bank-700 text-xs font-semibold">
                    Pay
                  </button>
                  <button onClick={async () => { await bankingApi.deleteBeneficiary(b.id); onReload(); }}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {beneficiaries.length === 0 && <p className="text-xs text-slate-500">No beneficiaries saved yet.</p>}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await bankingApi.addBeneficiary({ ...benForm, accountNo: Number(benForm.accountNo) });
                setBenForm({ beneficiaryName: '', accountNo: '', ifscCode: 'AJBK0001001', bankName: 'Ajeet Bank', nickname: '' });
                notify('success', 'Beneficiary saved!');
                onReload();
              } catch (err) { notify('error', err.response?.data?.message || 'Could not add beneficiary.'); }
            }}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-3 h-fit"
          >
            <h4 className="font-bold text-sm text-slate-800">Add New Payee</h4>
            <input required placeholder="Beneficiary Name" value={benForm.beneficiaryName}
              onChange={(e) => setBenForm({ ...benForm, beneficiaryName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" placeholder="Account No" value={benForm.accountNo}
                onChange={(e) => setBenForm({ ...benForm, accountNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input required placeholder="IFSC" value={benForm.ifscCode}
                onChange={(e) => setBenForm({ ...benForm, ifscCode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <input placeholder="Nickname (optional)" value={benForm.nickname}
              onChange={(e) => setBenForm({ ...benForm, nickname: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-xs font-semibold">
              Save Beneficiary
            </button>
          </form>
        </div>
      )}

      {/* AUTO-PAY / STANDING INSTRUCTIONS */}
      {subTab === 'autopay' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await bankingApi.createScheduledPayment({
                  ...spForm,
                  fromAccountNo: Number(spForm.fromAccountNo || firstAcc),
                  toAccountNo: Number(spForm.toAccountNo),
                  amount: Number(spForm.amount),
                });
                setSpForm((f) => ({ ...f, toAccountNo: '', beneficiaryName: '', amount: '', description: '' }));
                notify('success', 'Auto-Pay standing instruction created!');
                onReload();
              } catch (err) { notify('error', err.response?.data?.message || 'Failed to schedule payment.'); }
            }}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-3 h-fit"
          >
            <h4 className="font-bold text-sm text-slate-800">Setup Auto-Pay Standing Instruction</h4>
            <select value={spForm.fromAccountNo || firstAcc} onChange={(e) => setSpForm({ ...spForm, fromAccountNo: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              {activeAccounts.map((a) => <option key={a.accountNo} value={a.accountNo}>{a.accountNo} ({a.accountType})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" placeholder="Recipient A/C" value={spForm.toAccountNo}
                onChange={(e) => setSpForm({ ...spForm, toAccountNo: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input required placeholder="Payee Name" value={spForm.beneficiaryName}
                onChange={(e) => setSpForm({ ...spForm, beneficiaryName: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" placeholder="Amount (₹)" value={spForm.amount}
                onChange={(e) => setSpForm({ ...spForm, amount: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={spForm.frequency} onChange={(e) => setSpForm({ ...spForm, frequency: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="MONTHLY">MONTHLY</option>
                <option value="WEEKLY">WEEKLY</option>
              </select>
            </div>
            <input required type="date" value={spForm.nextExecutionDate}
              onChange={(e) => setSpForm({ ...spForm, nextExecutionDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Note (Monthly Rent / SIP)" value={spForm.description}
              onChange={(e) => setSpForm({ ...spForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full bg-bank-700 text-white py-2.5 rounded-xl text-xs font-semibold">
              Activate Auto-Pay
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {scheduledPayments.map((sp) => (
              <div key={sp.id} className="bg-white rounded-2xl p-4 border border-slate-200 card-shadow flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{sp.beneficiaryName}</span>
                    <StatusBadge value={sp.active ? 'ACTIVE' : 'CLOSED'} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    A/C {sp.fromAccountNo} → {sp.toAccountNo} • {sp.frequency} • Next Run: {sp.nextExecutionDate}
                  </p>
                  <p className="text-sm font-bold text-bank-700 mt-1">{formatINR(sp.amount)}</p>
                </div>
                <button
                  onClick={async () => { await bankingApi.toggleScheduledPayment(sp.id); onReload(); }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                >
                  {sp.active ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5" /> Resume</>}
                </button>
              </div>
            ))}
            {scheduledPayments.length === 0 && (
              <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">
                No scheduled auto-payments yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
