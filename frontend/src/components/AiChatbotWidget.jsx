import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, X, ArrowUpRight } from 'lucide-react';
import { chatbotApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

function formatMessage(text) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1' : ''}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

const ACTION_LABELS = {
  transfer: 'Open Transfer & UPI',
  transactions: 'View Statements',
  loans: 'Open Loans & EMI',
  fds: 'Open Investments (FD & RD)',
  cards: 'Manage Debit Cards',
  support: 'Open Support & Tickets',
  security: 'Open Profile & Security',
  tickets: 'Open Support Desk',
  overview: 'Go to Dashboard',
};

export default function AiChatbotWidget({ onNavigateTab }) {
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const quickPrompts = isAdmin
    ? ['Show bank summary', 'Pending loans status', 'Daily transfer limits', 'Latest transactions']
    : ['Spending insights', 'My UPI ID', 'Daily transfer limit', 'Last 5 transactions'];

  useEffect(() => {
    if (open && messages.length === 0) {
      chatbotApi
        .getHistory()
        .then((hist) => {
          if (hist.length > 0) {
            setMessages(hist);
          } else {
            setMessages([
              {
                id: 'welcome',
                sender: 'BOT',
                message:
                  'Namaste! I am **Ajeet Bank AI Assistant**. Ask me in English or Hinglish about your balances, spending insights, UPI ID, transfer limits, loans, FDs/RDs, or EMI calculations!',
              },
            ]);
          }
        })
        .catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;
    setInput('');
    const userMsg = { id: Date.now(), sender: 'USER', message: query };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const res = await chatbotApi.sendMessage(query);
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'BOT', message: res.reply, intent: res.intent, actionHint: res.actionHint },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'BOT', message: 'Sorry, could not reach AI assistant right now.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    await chatbotApi.clearHistory();
    setMessages([
      {
        id: 'welcome-new',
        sender: 'BOT',
        message: 'Chat cleared! How can I assist with your banking today?',
      },
    ]);
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 bg-gradient-to-r from-bank-700 to-indigo-600 hover:from-bank-900 hover:to-indigo-700 text-white px-5 py-3.5 rounded-full shadow-xl transition transform hover:scale-105"
        >
          <Sparkles className="w-5 h-5 text-amber-300" />
          <span className="font-semibold text-sm">AI Bank Assistant</span>
        </button>
      )}

      {open && (
        <div className="w-[370px] sm:w-[410px] h-[550px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-bank-900 via-bank-700 to-indigo-700 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h4 className="font-bold text-sm leading-tight">Ajeet Bank AI Assistant</h4>
                <p className="text-[11px] text-emerald-300">Online • 24×7 Support</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={clearChat} title="Clear Chat" className="p-1.5 rounded-lg hover:bg-white/15">
                <Trash2 className="w-4 h-4" />
              </button>
              <button onClick={() => setOpen(false)} title="Close" className="p-1.5 rounded-lg hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.sender === 'USER'
                      ? 'bg-bank-700 text-white rounded-br-none'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                  }`}
                >
                  {formatMessage(m.message)}
                  {m.sender === 'BOT' && m.actionHint && ACTION_LABELS[m.actionHint] && onNavigateTab && (
                    <button
                      onClick={() => { onNavigateTab(m.actionHint); setOpen(false); }}
                      className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-bank-700 font-semibold text-[11px] border border-blue-200 transition"
                    >
                      {ACTION_LABELS[m.actionHint]} <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2 text-xs text-slate-500 animate-pulse">
                  Analyzing live banking data...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                onClick={() => send(qp)}
                className="shrink-0 text-[11px] bg-blue-50 hover:bg-blue-100 text-bank-700 font-medium px-2.5 py-1 rounded-full border border-blue-200 transition"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask balance, UPI, spending, EMI..."
              className="flex-1 text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-bank-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-bank-700 hover:bg-bank-900 disabled:opacity-50 text-white p-2.5 rounded-xl transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
