import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import BankLogo from './BankLogo';

export default function ReceiptModal({ transaction, onClose }) {
  if (!transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-bank-900 to-bank-700 text-white px-6 py-4 flex items-center justify-between">
          <BankLogo size={36} lightText subtitle="Official Receipt" />
          <button onClick={onClose} className="no-print text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">Transaction {transaction.status}</p>
              <p className="text-xs text-emerald-700">{transaction.referenceNo}</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500">Transaction Type</span>
              <span className="font-semibold text-slate-900">{transaction.transactionType}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500">Account No</span>
              <span className="font-mono font-medium">{transaction.accountNo}</span>
            </div>
            {transaction.counterpartyAccountNo && (
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Counterparty A/C</span>
                <span className="font-mono font-medium">{transaction.counterpartyAccountNo}</span>
              </div>
            )}
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500">Amount</span>
              <span className="font-bold text-lg text-slate-900">
                ₹{Number(transaction.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500">Balance After</span>
              <span className="font-semibold text-emerald-700">
                ₹{Number(transaction.balanceAfter).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500 shrink-0">Description</span>
              <span className="text-right text-slate-800">{transaction.description || '-'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500">Date & Time</span>
              <span className="text-slate-800">{new Date(transaction.transactionTime).toLocaleString()}</span>
            </div>
          </div>

          <div className="no-print flex gap-3 pt-2">
            <button
              onClick={() => window.print()}
              className="flex-1 flex items-center justify-center gap-2 bg-bank-700 hover:bg-bank-900 text-white py-2.5 rounded-xl font-medium text-sm transition"
            >
              <Printer className="w-4 h-4" /> Print Receipt
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
