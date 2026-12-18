import React, { useState } from 'react';
import { Calculator, Plus, Lock, Unlock, Eye, EyeOff, LifeBuoy } from 'lucide-react';
import { bankingApi } from '../api/client';
import StatusBadge, { formatINR } from './StatusBadge';

export default function WealthAndSupport({
  mode, accounts, loans, fds, rds, cards, tickets, notify, onReload
}) {
  const activeAccounts = accounts.filter((a) => a.status === 'ACTIVE');
  const firstAcc = activeAccounts[0]?.accountNo ? String(activeAccounts[0].accountNo) : '';

  // Loans & EMI
  const [loanForm, setLoanForm] = useState({ linkedAccountNo: firstAcc, loanType: 'PERSONAL', principalAmount: '100000', tenureMonths: '24', purpose: '' });
  const [emiCalc, setEmiCalc] = useState({ principal: 500000, rate: 9.5, months: 24 });
  const monthlyRate = emiCalc.rate / 1200;
  const liveEmi = monthlyRate === 0 ? emiCalc.principal / emiCalc.months
    : (emiCalc.principal * monthlyRate * Math.pow(1 + monthlyRate, emiCalc.months)) / (Math.pow(1 + monthlyRate, emiCalc.months) - 1);

  // Investments (FD / RD)
  const [invTab, setInvTab] = useState('fd');
  const [fdForm, setFdForm] = useState({ sourceAccountNo: firstAcc, principalAmount: '25000', tenureMonths: '12', pin: '' });
  const [rdForm, setRdForm] = useState({ sourceAccountNo: firstAcc, monthlyInstallment: '3000', tenureMonths: '12', pin: '' });

  // Cards
  const [showCardDetails, setShowCardDetails] = useState({});

  // Support Tickets
  const [ticketForm, setTicketForm] = useState({ ticketType: 'CHEQUE_BOOK', subject: '', description: '' });

  if (mode === 'loans') {
    return (
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-4">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-bank-600" /> Interactive EMI Calculator
            </h4>
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Loan Amount</span><strong>{formatINR(emiCalc.principal)}</strong></div>
                <input type="range" min="25000" max="2500000" step="25000" value={emiCalc.principal}
                  onChange={(e) => setEmiCalc({ ...emiCalc, principal: Number(e.target.value) })} className="w-full accent-bank-700" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>Interest Rate</span><strong>{emiCalc.rate}% p.a.</strong></div>
                <input type="range" min="7.5" max="16" step="0.25" value={emiCalc.rate}
                  onChange={(e) => setEmiCalc({ ...emiCalc, rate: Number(e.target.value) })} className="w-full accent-bank-700" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>Tenure</span><strong>{emiCalc.months} Months</strong></div>
                <input type="range" min="6" max="120" step="6" value={emiCalc.months}
                  onChange={(e) => setEmiCalc({ ...emiCalc, months: Number(e.target.value) })} className="w-full accent-bank-700" />
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs space-y-1">
              <div className="flex justify-between"><span>Monthly EMI:</span><strong className="text-base text-bank-900">{formatINR(liveEmi)}</strong></div>
              <div className="flex justify-between"><span>Total Interest:</span><strong>{formatINR(liveEmi * emiCalc.months - emiCalc.principal)}</strong></div>
              <div className="flex justify-between"><span>Total Payable:</span><strong>{formatINR(liveEmi * emiCalc.months)}</strong></div>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await bankingApi.applyLoan({
                  ...loanForm,
                  linkedAccountNo: Number(loanForm.linkedAccountNo || firstAcc),
                  principalAmount: Number(loanForm.principalAmount),
                  tenureMonths: Number(loanForm.tenureMonths),
                });
                setLoanForm((f) => ({ ...f, purpose: '' }));
                notify('success', 'Loan application submitted for Admin approval!');
                onReload();
              } catch (err) { notify('error', err.response?.data?.message || 'Loan application failed.'); }
            }}
            className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-3"
          >
            <h4 className="font-bold text-slate-800">Apply for a Loan</h4>
            <select value={loanForm.linkedAccountNo || firstAcc} onChange={(e) => setLoanForm({ ...loanForm, linkedAccountNo: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              {activeAccounts.map((a) => <option key={a.accountNo} value={a.accountNo}>Credit to A/C {a.accountNo}</option>)}
            </select>
            <select value={loanForm.loanType} onChange={(e) => setLoanForm({ ...loanForm, loanType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="PERSONAL">Personal Loan (11.50%)</option>
              <option value="HOME">Home Loan (8.50%)</option>
              <option value="EDUCATION">Education Loan (9.00%)</option>
              <option value="VEHICLE">Vehicle Loan (9.75%)</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="5000" placeholder="Principal (₹)" value={loanForm.principalAmount}
                onChange={(e) => setLoanForm({ ...loanForm, principalAmount: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input required type="number" min="3" max="360" placeholder="Months" value={loanForm.tenureMonths}
                onChange={(e) => setLoanForm({ ...loanForm, tenureMonths: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <input required placeholder="Purpose of loan" value={loanForm.purpose}
              onChange={(e) => setLoanForm({ ...loanForm, purpose: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full bg-bank-700 hover:bg-bank-900 text-white py-2.5 rounded-xl font-semibold text-sm">
              Submit Loan Application
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h4 className="font-bold text-slate-800">My Loans</h4>
          {loans.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{l.loanNumber}</span>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 rounded-md font-medium">{l.loanType}</span>
                  <StatusBadge value={l.status} />
                </div>
                <p className="text-xs text-slate-500 mt-1">{l.purpose} • Linked A/C {l.linkedAccountNo}</p>
                <p className="text-xs text-slate-700 mt-2">
                  Principal: <strong>{formatINR(l.principalAmount)}</strong> • EMI: <strong>{formatINR(l.emiAmount)}</strong> • Remaining: <strong>{formatINR(l.remainingBalance)}</strong> ({l.paidEmis}/{l.tenureMonths} EMIs)
                </p>
              </div>
              {l.status === 'ACTIVE' && (
                <button
                  onClick={async () => {
                    const pin = window.prompt('Enter 4-digit PIN of linked account to pay EMI:');
                    if (!pin) return;
                    try { await bankingApi.payEmi(l.id, pin); notify('success', 'EMI payment successful!'); onReload(); }
                    catch (err) { notify('error', err.response?.data?.message || 'EMI payment failed.'); }
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  Pay EMI ({formatINR(l.emiAmount)})
                </button>
              )}
            </div>
          ))}
          {loans.length === 0 && <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">No loans yet.</div>}
        </div>
      </div>
    );
  }

  if (mode === 'fds') {
    const fdRate = Number(fdForm.tenureMonths) >= 24 ? 7.25 : Number(fdForm.tenureMonths) >= 12 ? 6.75 : 6.0;
    const fdMat = Number(fdForm.principalAmount || 0) * Math.pow(1 + fdRate / 400, 4 * (Number(fdForm.tenureMonths) / 12));

    return (
      <div className="space-y-5">
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit">
          <button onClick={() => setInvTab('fd')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${invTab === 'fd' ? 'bg-bank-700 text-white' : 'text-slate-600'}`}>
            Fixed Deposits (FD)
          </button>
          <button onClick={() => setInvTab('rd')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${invTab === 'rd' ? 'bg-bank-700 text-white' : 'text-slate-600'}`}>
            Recurring Deposits (RD)
          </button>
        </div>

        {invTab === 'fd' ? (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await bankingApi.bookFd({
                    sourceAccountNo: Number(fdForm.sourceAccountNo || firstAcc),
                    principalAmount: Number(fdForm.principalAmount),
                    tenureMonths: Number(fdForm.tenureMonths),
                    pin: fdForm.pin,
                  });
                  setFdForm((f) => ({ ...f, pin: '' }));
                  notify('success', 'Fixed Deposit booked!');
                  onReload();
                } catch (err) { notify('error', err.response?.data?.message || 'Could not book FD.'); }
              }}
              className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4 h-fit"
            >
              <h4 className="font-bold text-slate-800">Book Fixed Deposit (Up to 7.25% p.a.)</h4>
              <select value={fdForm.sourceAccountNo || firstAcc} onChange={(e) => setFdForm({ ...fdForm, sourceAccountNo: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                {activeAccounts.map((a) => <option key={a.accountNo} value={a.accountNo}>{a.accountNo} — {formatINR(a.balance)}</option>)}
              </select>
              <input required type="number" min="1000" placeholder="Principal Amount (₹)" value={fdForm.principalAmount}
                onChange={(e) => setFdForm({ ...fdForm, principalAmount: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <select value={fdForm.tenureMonths} onChange={(e) => setFdForm({ ...fdForm, tenureMonths: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                <option value="6">6 Months (6.00% p.a.)</option>
                <option value="12">12 Months (6.75% p.a.)</option>
                <option value="24">24 Months (7.25% p.a.)</option>
                <option value="36">36 Months (7.25% p.a.)</option>
              </select>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs flex justify-between">
                <span>Estimated Maturity ({fdRate}%):</span>
                <strong className="text-emerald-800">{formatINR(fdMat)}</strong>
              </div>
              <input required type="password" pattern="\d{4}" maxLength={4} placeholder="4-Digit Account PIN" value={fdForm.pin}
                onChange={(e) => setFdForm({ ...fdForm, pin: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <button type="submit" className="w-full bg-bank-700 hover:bg-bank-900 text-white py-3 rounded-xl font-semibold text-sm">
                Book Fixed Deposit
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {fds.map((fd) => (
                <div key={fd.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2"><span className="font-bold">{fd.fdNumber}</span><StatusBadge value={fd.status} /></div>
                    <p className="text-xs text-slate-500 mt-1">Source A/C {fd.sourceAccountNo} • {fd.tenureMonths}m @ {fd.interestRate}%</p>
                    <p className="text-sm mt-2">Invested: <strong>{formatINR(fd.principalAmount)}</strong> → Maturity: <strong className="text-emerald-700">{formatINR(fd.maturityAmount)}</strong> on {fd.maturityDate}</p>
                  </div>
                  {fd.status === 'ACTIVE' && (
                    <button onClick={async () => { await bankingApi.closeFd(fd.id); notify('success', 'FD proceeds credited!'); onReload(); }}
                      className="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold">
                      Break / Redeem FD
                    </button>
                  )}
                </div>
              ))}
              {fds.length === 0 && <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">No Fixed Deposits booked yet.</div>}
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await bankingApi.bookRd({
                    sourceAccountNo: Number(rdForm.sourceAccountNo || firstAcc),
                    monthlyInstallment: Number(rdForm.monthlyInstallment),
                    tenureMonths: Number(rdForm.tenureMonths),
                    pin: rdForm.pin,
                  });
                  setRdForm((f) => ({ ...f, pin: '' }));
                  notify('success', 'Recurring Deposit (RD) started!');
                  onReload();
                } catch (err) { notify('error', err.response?.data?.message || 'Could not start RD.'); }
              }}
              className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4 h-fit"
            >
              <h4 className="font-bold text-slate-800">Start Monthly Recurring Deposit (Up to 7.10% p.a.)</h4>
              <select value={rdForm.sourceAccountNo || firstAcc} onChange={(e) => setRdForm({ ...rdForm, sourceAccountNo: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                {activeAccounts.map((a) => <option key={a.accountNo} value={a.accountNo}>{a.accountNo} — {formatINR(a.balance)}</option>)}
              </select>
              <input required type="number" min="500" placeholder="Monthly Installment (₹)" value={rdForm.monthlyInstallment}
                onChange={(e) => setRdForm({ ...rdForm, monthlyInstallment: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <select value={rdForm.tenureMonths} onChange={(e) => setRdForm({ ...rdForm, tenureMonths: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                <option value="6">6 Months (6.50% p.a.)</option>
                <option value="12">12 Months (6.50% p.a.)</option>
                <option value="24">24 Months (7.10% p.a.)</option>
                <option value="36">36 Months (7.10% p.a.)</option>
              </select>
              <input required type="password" pattern="\d{4}" maxLength={4} placeholder="4-Digit Account PIN" value={rdForm.pin}
                onChange={(e) => setRdForm({ ...rdForm, pin: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-semibold text-sm">
                Start Monthly RD
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {rds.map((rd) => (
                <div key={rd.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2"><span className="font-bold">{rd.rdNumber}</span><StatusBadge value={rd.status} /></div>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatINR(rd.monthlyInstallment)}/mo • Paid {rd.paidInstallments}/{rd.tenureMonths} • Next Debit: {rd.nextDebitDate}
                    </p>
                    <p className="text-sm mt-2">Deposited: <strong>{formatINR(rd.totalDeposited)}</strong> → Maturity: <strong className="text-emerald-700">{formatINR(rd.maturityAmount)}</strong></p>
                  </div>
                  {rd.status === 'ACTIVE' && (
                    <div className="flex gap-2">
                      <button onClick={async () => { await bankingApi.payRd(rd.id); notify('success', 'RD installment paid!'); onReload(); }}
                        className="px-3 py-2 rounded-xl bg-bank-700 text-white text-xs font-semibold">
                        Pay Next
                      </button>
                      <button onClick={async () => { await bankingApi.closeRd(rd.id); notify('success', 'RD closed & credited!'); onReload(); }}
                        className="px-3 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold">
                        Close RD
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {rds.length === 0 && <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">No Recurring Deposits yet.</div>}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'cards') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-slate-800">Virtual Debit Cards</h3>
          {accounts.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={async () => { await bankingApi.issueCard({ accountNo: accounts[0].accountNo, cardNetwork: 'VISA' }); notify('success', 'New Virtual VISA Card issued!'); onReload(); }}
                className="bg-bank-700 hover:bg-bank-900 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Issue VISA
              </button>
              <button
                onClick={async () => { await bankingApi.issueCard({ accountNo: accounts[0].accountNo, cardNetwork: 'RUPAY' }); notify('success', 'New Virtual RuPay Card issued!'); onReload(); }}
                className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Issue RuPay
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((c) => {
            const visible = !!showCardDetails[c.id];
            return (
              <div key={c.id} className="space-y-3">
                <div className={`rounded-2xl p-6 text-white shadow-xl bg-gradient-to-br transition transform hover:-translate-y-0.5 ${
                  c.status === 'BLOCKED' ? 'from-slate-700 to-slate-900 opacity-80' : 'from-bank-950 via-bank-700 to-indigo-700'
                }`}>
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-xs font-bold tracking-widest uppercase">AJEET BANK</span>
                    <span className="text-sm font-extrabold italic">{c.cardNetwork}</span>
                  </div>
                  <p className="font-mono text-lg tracking-widest mb-6">
                    {visible ? c.maskedCardNumber : `•••• •••• •••• ${c.maskedCardNumber.slice(-4)}`}
                  </p>
                  <div className="flex justify-between items-end text-xs">
                    <div>
                      <p className="text-blue-200 text-[10px]">CARD HOLDER</p>
                      <p className="font-semibold">{c.holderName}</p>
                    </div>
                    <div>
                      <p className="text-blue-200 text-[10px]">EXPIRES</p>
                      <p className="font-semibold">{c.expiryDate}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-xs">
                    <StatusBadge value={c.status} />
                    <button onClick={() => setShowCardDetails((s) => ({ ...s, [c.id]: !s[c.id] }))}
                      className="text-slate-500 hover:text-slate-800" title="Show/Hide">
                      {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button onClick={async () => { await bankingApi.toggleCard(c.id); onReload(); }}
                    className="flex items-center gap-1 text-xs font-semibold text-bank-700 hover:underline">
                    {c.status === 'ACTIVE' ? <><Lock className="w-3.5 h-3.5" /> Freeze Card</> : <><Unlock className="w-3.5 h-3.5" /> Unblock</>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // SUPPORT & SERVICE REQUESTS
  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await bankingApi.createTicket(ticketForm);
            setTicketForm({ ticketType: 'CHEQUE_BOOK', subject: '', description: '' });
            notify('success', 'Service request submitted! Our team will respond shortly.');
            onReload();
          } catch (err) { notify('error', err.response?.data?.message || 'Could not submit request.'); }
        }}
        className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 card-shadow space-y-4 h-fit"
      >
        <h4 className="font-bold text-slate-800 flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-bank-600" /> Raise Service Request / Ticket
        </h4>
        <select value={ticketForm.ticketType} onChange={(e) => setTicketForm({ ...ticketForm, ticketType: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
          <option value="CHEQUE_BOOK">Cheque Book Request</option>
          <option value="DISPUTE">Transaction Dispute</option>
          <option value="CARD_UPGRADE">Debit Card Upgrade</option>
          <option value="ADDRESS_CHANGE">Address / Branch Change</option>
          <option value="GENERAL">General Support</option>
        </select>
        <input required placeholder="Subject (e.g. Request 25-leaf Cheque Book)" value={ticketForm.subject}
          onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
        <textarea required rows={3} placeholder="Describe your request in detail..." value={ticketForm.description}
          onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
        <button type="submit" className="w-full bg-bank-700 hover:bg-bank-900 text-white py-2.5 rounded-xl font-semibold text-sm">
          Submit Request
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        <h4 className="font-bold text-slate-800">My Service Requests</h4>
        {tickets.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl p-5 border border-slate-200 card-shadow space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-bank-700">{t.ticketNumber}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 font-medium">{t.ticketType}</span>
              </div>
              <StatusBadge value={t.status === 'OPEN' ? 'PENDING' : t.status === 'RESOLVED' ? 'VERIFIED' : 'REJECTED'} />
            </div>
            <p className="font-semibold text-sm text-slate-900">{t.subject}</p>
            <p className="text-xs text-slate-600">{t.description}</p>
            {t.adminRemarks && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg mt-2">
                <strong>Bank Response:</strong> {t.adminRemarks}
              </p>
            )}
          </div>
        ))}
        {tickets.length === 0 && <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">No service requests raised yet.</div>}
      </div>
    </div>
  );
}
