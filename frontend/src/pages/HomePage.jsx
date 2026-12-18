import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark, ShieldCheck, ArrowRight, CreditCard, PiggyBank, HandCoins,
  Bot, Calculator, CheckCircle2, PhoneCall, Clock, Lock, Globe, Sparkles,
  QrCode, FileText, Star, Award, Building2, Headphones, ArrowUpRight, Send,
  ChevronLeft, ChevronRight, Quote
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import BankLogo from '../components/BankLogo';

const HERO_SLIDES = [
  {
    badge: 'Earn up to 7.25% p.a. on FDs • Zero Fee UPI & IMPS',
    headlineStart: 'Banking Built for ',
    headlineAccent: 'Speed, Trust',
    headlineEnd: ' & Growth',
    desc: 'Experience seamless digital banking — open accounts online in 2 minutes, pay via UPI & QR, automate monthly savings, and manage everything with your 24×7 AI Banking Assistant.',
    ctaPrimary: { label: 'Open Digital Account', to: '/register' },
    ctaSecondary: { label: 'Sign In to NetBanking', to: '/login' },
    cardTag: 'Digital Savings •••• 0001',
    cardAmount: '₹1,73,500.00',
    cardStatus: 'KYC Verified',
    cardBadge: 'AJEET PLATINUM',
  },
  {
    badge: 'Fixed Deposits up to 7.25% p.a. • Monthly RD SIPs from ₹500',
    headlineStart: 'Multiply Your ',
    headlineAccent: 'Savings & Wealth',
    headlineEnd: ' Automatically',
    desc: 'Lock in guaranteed quarterly-compounded returns with Fixed Deposits or build disciplined wealth via automated monthly Recurring Deposits and Standing Instructions.',
    ctaPrimary: { label: 'Start Investing Today', to: '/register' },
    ctaSecondary: { label: 'Explore Rates', href: '#loans' },
    cardTag: 'Fixed Deposit Goal • FD-100501',
    cardAmount: '₹53,461.18',
    cardStatus: '7.25% p.a. Yield',
    cardBadge: 'WEALTH GROWTH',
  },
  {
    badge: 'Instant @ajeetbank UPI • Scannable QR & Smart AI Copilot',
    headlineStart: 'Instant UPI & ',
    headlineAccent: 'AI-Powered',
    headlineEnd: ' Control',
    desc: 'Verify recipients before paying, protect high-value transfers with 6-digit OTP, freeze virtual cards in one tap, and ask our AI Assistant anything about your finances.',
    ctaPrimary: { label: 'Get Your UPI ID', to: '/register' },
    ctaSecondary: { label: 'NetBanking Login', to: '/login' },
    cardTag: 'UPI Handle • rahul.0001@ajeetbank',
    cardAmount: 'Instant 24×7',
    cardStatus: 'OTP + PIN Secured',
    cardBadge: 'SMART UPI PAY',
  },
];

const OFFER_CARDS = [
  { title: 'Zero-Fee Instant UPI', tag: 'PAYMENTS', desc: 'Send & receive instantly with your @ajeetbank UPI ID and scannable QR code.', color: 'from-blue-600 to-indigo-700', icon: QrCode },
  { title: '7.25% p.a. Fixed Deposits', tag: 'WEALTH', desc: 'Quarterly compounding returns with instant premature redemption anytime.', color: 'from-emerald-600 to-teal-700', icon: PiggyBank },
  { title: 'Home Loans @ 8.50%', tag: 'CREDIT', desc: 'Quick digital approval with direct disbursement to your linked bank account.', color: 'from-violet-600 to-purple-700', icon: HandCoins },
  { title: 'Virtual VISA & RuPay', tag: 'CARDS', desc: 'Instant digital debit cards with one-tap freeze, unblock & daily limit control.', color: 'from-slate-800 to-bank-950', icon: CreditCard },
  { title: 'Automated RD & Auto-Pay', tag: 'AUTOMATION', desc: 'Schedule monthly rent, SIPs, and recurring deposits without lifting a finger.', color: 'from-amber-600 to-orange-700', icon: Clock },
  { title: '24×7 AI Banking Assistant', tag: 'SMART AI', desc: 'Check balances, spending insights, transfer limits & EMIs in English or Hinglish.', color: 'from-cyan-600 to-blue-700', icon: Bot },
];

const FEATURE_TABS = [
  {
    id: 'savings',
    label: 'Digital Accounts',
    title: 'Zero-Hassle Savings, Salary & Business Accounts',
    desc: 'Open an account online in minutes with instant account number, IFSC, UPI ID, and a virtual VISA or RuPay debit card.',
    points: ['Up to 4.50% p.a. interest credited monthly', '₹1,00,000 to ₹5,00,000 daily transfer limits', 'Instant downloadable PDF & CSV e-Statements'],
    metricLabel: 'Savings & Salary Yield',
    metricValue: '4.50% p.a.',
    badge: 'DICGC Insured up to ₹5L',
  },
  {
    id: 'upi',
    label: 'UPI & Auto-Pay',
    title: 'Scan, Pay & Automate Recurring Bills Seamlessly',
    desc: 'Every account comes with a personalized @ajeetbank UPI ID, scannable QR code, saved payee directory, and scheduled auto-pay.',
    points: ['Instant UPI ID verification before sending', 'OTP + 4-digit PIN protection on high-value transfers', 'Weekly & monthly standing instructions'],
    metricLabel: 'Transfer Speed',
    metricValue: 'Instant 24×7',
    badge: 'Zero IMPS / UPI Fee',
  },
  {
    id: 'wealth',
    label: 'FD, RD & Loans',
    title: 'Grow Wealth Steadily or Finance Big Milestones',
    desc: 'Lock in up to 7.25% p.a. on Fixed Deposits, start Recurring Deposits from ₹500/month, or apply for fast-approval loans.',
    points: ['FD returns up to 7.25% p.a. with premature liquidity', 'Monthly RD SIPs with automated installment tracking', 'Home loans starting at 8.50% p.a.'],
    metricLabel: 'Max FD Return',
    metricValue: '7.25% p.a.',
    badge: 'Instant Disbursement',
  },
  {
    id: 'ai',
    label: 'AI Assistant',
    title: 'Your 24×7 Personal Banking Copilot',
    desc: 'Ask about live balances, spending categories, daily transfer limits, recent transactions, or EMI plans in English or Hinglish.',
    points: ['Real-time balance & spending category breakdown', 'Live remaining daily transfer limit check', 'Instant EMI & FD maturity projections'],
    metricLabel: 'Availability',
    metricValue: '24×7 Live',
    badge: 'Smart Banking Copilot',
  },
];

const TESTIMONIALS = [
  { name: 'Rahul Sharma', city: 'Noida', role: 'Software Engineer', quote: 'Opening my digital savings & salary accounts took under 2 minutes. Instant PDF statements and UPI QR payments make daily life effortless.' },
  { name: 'Priya Verma', city: 'Bengaluru', role: 'Business Founder', quote: 'The ₹5 Lakh Current Account limit, beneficiary directory, and OTP protection give our business complete peace of mind.' },
  { name: 'Ananya Gupta', city: 'Mumbai', role: 'Product Designer', quote: 'I love the Dark Mode dashboard and the AI Assistant — asking "how much can I transfer today" gives my exact remaining limit immediately!' },
];

export default function HomePage() {
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [activeFeature, setActiveFeature] = useState('savings');
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(9.0);
  const [months, setMonths] = useState(36);
  const offerSliderRef = useRef(null);

  useEffect(() => {
    if (heroPaused) return;
    const id = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(id);
  }, [heroPaused]);

  useEffect(() => {
    const id = setInterval(() => setReviewIdx((i) => (i + 1) % TESTIMONIALS.length), 6000);
    return () => clearInterval(id);
  }, []);

  const slideOffers = (dir) => {
    if (!offerSliderRef.current) return;
    offerSliderRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const monthlyRate = rate / 1200;
  const emi =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1);
  const totalPayable = emi * months;
  const totalInterest = totalPayable - principal;
  const principalPct = Math.round((principal / totalPayable) * 100);

  const fmt = (v) => '₹' + Math.round(v).toLocaleString('en-IN');
  const currentTab = FEATURE_TABS.find((t) => t.id === activeFeature);
  const slide = HERO_SLIDES[heroIdx];
  const review = TESTIMONIALS[reviewIdx];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Utility Bar */}
      <div className="bg-bank-950 text-slate-300 text-xs py-2 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-emerald-400" /> 24×7 Toll-Free: <strong className="text-white">1800-209-4500</strong>
            </span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span className="hidden sm:inline">Deposits Insured up to ₹5,00,000</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:inline text-slate-400">RBI Licensed Digital Banking Partner</span>
            <span className="flex items-center gap-1 text-emerald-400 font-medium">
              <Lock className="w-3.5 h-3.5" /> 256-Bit TLS Encrypted
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <BankLogo size={40} />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#offers" className="hover:text-bank-700 dark:hover:text-blue-400 transition">Offers</a>
            <a href="#features" className="hover:text-bank-700 dark:hover:text-blue-400 transition">Explore</a>
            <a href="#accounts" className="hover:text-bank-700 dark:hover:text-blue-400 transition">Accounts</a>
            <a href="#loans" className="hover:text-bank-700 dark:hover:text-blue-400 transition">Loans & FDs</a>
            <a href="#calculator" className="hover:text-bank-700 dark:hover:text-blue-400 transition">EMI Calculator</a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-bank-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition"
            >
              NetBanking Login
            </Link>
            <Link
              to="/register"
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-bank-700 to-indigo-600 hover:from-bank-900 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-md shadow-blue-700/20 transition"
            >
              Open Account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Interactive Slider Section */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative overflow-hidden bg-gradient-to-br from-bank-950 via-bank-900 to-indigo-950 text-white"
      >
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6 transition-all duration-500">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-dark border border-white/15 text-xs font-semibold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" /> {slide.badge}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight leading-[1.12]">
              {slide.headlineStart}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-cyan-300 to-blue-300">
                {slide.headlineAccent}
              </span>
              {slide.headlineEnd}
            </h1>
            <p className="text-base sm:text-lg text-blue-100/80 max-w-xl leading-relaxed">
              {slide.desc}
            </p>
            <div className="flex flex-wrap gap-3.5 pt-1">
              <Link
                to={slide.ctaPrimary.to}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm shadow-xl shadow-emerald-500/20 transition transform hover:-translate-y-0.5"
              >
                {slide.ctaPrimary.label} <ArrowRight className="w-4 h-4" />
              </Link>
              {slide.ctaSecondary.to ? (
                <Link
                  to={slide.ctaSecondary.to}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl glass-dark hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition"
                >
                  {slide.ctaSecondary.label}
                </Link>
              ) : (
                <a
                  href={slide.ctaSecondary.href}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl glass-dark hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition"
                >
                  {slide.ctaSecondary.label}
                </a>
              )}
            </div>

            {/* Slider Controls */}
            <div className="flex items-center gap-4 pt-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                  className="p-2 rounded-full glass-dark hover:bg-white/20 border border-white/15 transition"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)}
                  className="p-2 rounded-full glass-dark hover:bg-white/20 border border-white/15 transition"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                {HERO_SLIDES.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setHeroIdx(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      heroIdx === i ? 'w-8 bg-emerald-400' : 'w-2 bg-white/30 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Live Interactive Card Showcase */}
          <div className="lg:col-span-6">
            <div className="glass-dark border border-white/15 rounded-3xl p-6 space-y-5 shadow-2xl">
              <div className="bg-white text-slate-900 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{slide.cardTag}</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{slide.cardAmount}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    {slide.cardStatus}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-1.5 bg-slate-50 rounded-xl p-2.5">
                    <Send className="w-3.5 h-3.5 text-bank-600" /> Send Money
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 rounded-xl p-2.5">
                    <QrCode className="w-3.5 h-3.5 text-indigo-600" /> UPI & QR
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 rounded-xl p-2.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-600" /> e-Statement
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl p-5 bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-900 border border-white/20 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-5">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-blue-200">{slide.cardBadge}</span>
                    <span className="text-sm font-extrabold italic">VISA</span>
                  </div>
                  <p className="font-mono text-base tracking-widest mb-4">4532 •••• •••• 8924</p>
                  <div className="flex justify-between text-[10px] text-blue-200">
                    <span>INSTANT VIRTUAL CARD</span>
                    <span className="text-emerald-300 font-bold">ACTIVE</span>
                  </div>
                </div>

                <div className="bg-white/10 rounded-2xl p-4 border border-white/10 space-y-2.5 text-xs">
                  <p className="font-bold text-blue-100 uppercase tracking-wider text-[10px]">Live Smart Activity</p>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-200">Monthly Interest</span>
                    <span className="text-emerald-300 font-bold">+₹425.00</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-200">UPI • Priya Store</span>
                    <span className="text-rose-300 font-bold">-₹1,250.00</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-200">FD Maturity Goal</span>
                    <span className="text-cyan-300 font-bold">7.25% p.a.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Continuous Auto-Sliding Live Banking Ticker */}
      <div className="bg-bank-900 border-y border-white/10 text-white py-3 overflow-hidden select-none">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused] items-center gap-10 text-xs font-semibold tracking-wide">
          {[...Array(2)].map((_, dup) => (
            <div key={dup} className="flex items-center gap-10 shrink-0">
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Savings 4.00% p.a.</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Salary Account 4.50% p.a.</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-400" /> Fixed Deposits up to 7.25% p.a.</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Home Loans @ 8.50% p.a.</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-400" /> Instant 24×7 Zero-Fee UPI & IMPS</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-400" /> DICGC Insured up to ₹5,00,000</span>
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" /> 24×7 AI Banking Assistant</span>
            </div>
          ))}
        </div>
      </div>

      {/* Continuous Auto-Sliding Offers & Services Carousel */}
      <section id="offers" className="max-w-7xl mx-auto px-4 sm:px-8 pt-14 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bank-600">Featured Banking Suite</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Continuous Banking Highlights</h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">Auto-sliding • Hover any card to pause</span>
        </div>

        <div className="relative overflow-hidden py-2">
          <div className="flex w-max gap-5 animate-marquee-slow hover:[animation-play-state:paused]">
            {[...OFFER_CARDS, ...OFFER_CARDS].map((card, idx) => {
              const Icon = card.icon;
              return (
                <div
                  key={`${card.title}-${idx}`}
                  className={`shrink-0 w-[290px] sm:w-[320px] rounded-3xl p-6 text-white bg-gradient-to-br ${card.color} shadow-lg flex flex-col justify-between transition transform hover:-translate-y-1`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold tracking-widest px-2.5 py-1 rounded-full bg-white/15">
                        {card.tag}
                      </span>
                      <Icon className="w-5 h-5 text-white/90" />
                    </div>
                    <h3 className="text-lg font-bold">{card.title}</h3>
                    <p className="text-xs text-white/85 mt-2 leading-relaxed">{card.desc}</p>
                  </div>
                  <Link
                    to="/register"
                    className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-white hover:underline"
                  >
                    Explore Feature <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Feature Showcase Tabs */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-bank-600">Everything In One Place</p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">Modern Banking Designed Around You</h2>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {FEATURE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFeature(tab.id)}
              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition ${
                activeFeature === tab.id
                  ? 'bg-bank-900 text-white shadow-md'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {currentTab && (
          <div className="bg-gradient-to-br from-slate-50 to-blue-50/60 dark:from-slate-900 dark:to-slate-800 border border-slate-200 rounded-3xl p-8 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-blue-100 text-bank-700">
                {currentTab.badge}
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{currentTab.title}</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{currentTab.desc}</p>
              <ul className="space-y-2.5 pt-2">
                {currentTab.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> {pt}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-5 bg-white rounded-2xl p-7 border border-slate-200 card-shadow space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{currentTab.metricLabel}</p>
              <p className="text-4xl font-extrabold text-bank-700 dark:text-blue-400">{currentTab.metricValue}</p>
              <p className="text-xs text-slate-500">Backed by real-time fraud monitoring, PIN protection, and instant customer support.</p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-slate-900 hover:bg-bank-700 text-white px-5 py-3 rounded-xl text-xs font-bold transition"
              >
                Get Started Now <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Accounts Grid */}
      <section id="accounts" className="max-w-7xl mx-auto px-4 sm:px-8 pb-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-bank-600">Account Plans</p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">Choose the Right Account for Your Needs</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: 'Digital Savings Account',
              rate: '4.00% p.a.',
              desc: 'Everyday banking with monthly interest credits, free UPI/IMPS transfers, and instant RuPay virtual debit card.',
              icon: PiggyBank,
              featured: false,
              points: ['Instant digital e-KYC', '₹1,00,000 daily transfer limit', 'PDF & CSV e-Statements'],
            },
            {
              title: 'Corporate Salary Account',
              rate: '4.50% p.a.',
              desc: 'Earn higher interest on monthly income with preferential loan rates and zero minimum balance requirement.',
              icon: CreditCard,
              featured: true,
              points: ['Highest 4.50% p.a. savings rate', 'Priority Home & Personal Loans', 'Auto-Pay & RD SIP ready'],
            },
            {
              title: 'Business Current Account',
              rate: '₹5,00,000 Limit',
              desc: 'Built for founders, merchants, and enterprises needing high daily limits and instant beneficiary payouts.',
              icon: Globe,
              featured: false,
              points: ['₹5,00,000 daily transfer limit', 'Instant VISA virtual debit card', 'Cheque book & dispute desk'],
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-3xl p-7 transition flex flex-col justify-between ${
                  item.featured
                    ? 'bg-bank-950 text-white shadow-2xl ring-2 ring-blue-500/40'
                    : 'bg-white border border-slate-200 card-shadow hover:shadow-xl'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      item.featured ? 'bg-white/10 text-emerald-300' : 'bg-blue-50 text-bank-700'
                    }`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      item.featured ? 'bg-emerald-400 text-slate-950' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {item.rate}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold">{item.title}</h3>
                  <p className={`text-sm mt-2 ${item.featured ? 'text-slate-300' : 'text-slate-600'}`}>{item.desc}</p>
                  <ul className={`mt-5 space-y-2.5 text-xs ${item.featured ? 'text-slate-200' : 'text-slate-700'}`}>
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {pt}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className={`mt-7 w-full text-center py-3 rounded-xl text-xs font-bold transition ${
                    item.featured
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      : 'bg-slate-900 hover:bg-bank-700 text-white'
                  }`}
                >
                  Open {item.title.split(' ')[1]} Account
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Loans & Fixed Deposits Rates */}
      <section id="loans" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl p-7 border border-slate-200 card-shadow">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <HandCoins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Instant Personal & Home Loans</h3>
                <p className="text-xs text-slate-500">Direct disbursement to your linked Ajeet Bank account</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Home Loan', '8.50% p.a.'],
                ['Education Loan', '9.00% p.a.'],
                ['Vehicle Loan', '9.75% p.a.'],
                ['Personal Loan', '11.50% p.a.'],
              ].map(([name, val]) => (
                <div key={name} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-200 transition">
                  <p className="text-xs text-slate-500">{name}</p>
                  <p className="text-lg font-extrabold text-bank-700 dark:text-blue-400 mt-0.5">{val}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-7 border border-slate-200 card-shadow">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Fixed & Recurring Deposits</h3>
                <p className="text-xs text-slate-500">Guaranteed high returns with flexible tenure options</p>
              </div>
            </div>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex justify-between"><span className="text-slate-600">FD: 3 to 11 Months</span><span className="font-bold text-emerald-600">6.00% p.a.</span></div>
              <div className="py-3 flex justify-between"><span className="text-slate-600">FD: 12 to 23 Months</span><span className="font-bold text-emerald-600">6.75% p.a.</span></div>
              <div className="py-3 flex justify-between"><span className="text-slate-600">FD: 24 Months & Above</span><span className="font-bold text-emerald-600">7.25% p.a.</span></div>
              <div className="py-3 flex justify-between"><span className="text-slate-600">Monthly Recurring Deposit (RD)</span><span className="font-bold text-indigo-500">Up to 7.10% p.a.</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive EMI Calculator */}
      <section id="calculator" className="max-w-5xl mx-auto px-4 sm:px-8 py-16">
        <div className="bg-gradient-to-br from-bank-950 via-bank-900 to-indigo-900 text-white rounded-3xl p-8 sm:p-10 shadow-2xl grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Calculator className="w-4 h-4" /> Interactive Financial Planner
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold">Calculate Your Monthly EMI</h3>
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex justify-between mb-1"><span className="text-blue-200">Loan Amount</span><strong>{fmt(principal)}</strong></div>
                <input type="range" min="50000" max="5000000" step="25000" value={principal}
                  onChange={(e) => setPrincipal(Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span className="text-blue-200">Interest Rate (% p.a.)</span><strong>{rate}%</strong></div>
                <input type="range" min="7" max="16" step="0.25" value={rate}
                  onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span className="text-blue-200">Tenure (Months)</span><strong>{months} Months</strong></div>
                <input type="range" min="6" max="120" step="6" value={months}
                  onChange={(e) => setMonths(Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>
            </div>
          </div>

          <div className="md:col-span-5 bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-xl">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Estimated Monthly EMI</p>
              <p className="text-3xl font-extrabold text-bank-700 dark:text-blue-400 mt-1">{fmt(emi)}</p>
            </div>
            <div>
              <div className="h-2.5 w-full rounded-full bg-amber-400 overflow-hidden">
                <div className="h-full bg-bank-700" style={{ width: `${principalPct}%` }} />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mt-1.5">
                <span className="text-bank-700 dark:text-blue-400">● Principal ({principalPct}%)</span>
                <span className="text-amber-600">● Interest ({100 - principalPct}%)</span>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Principal</span><span className="font-semibold">{fmt(principal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Total Interest</span><span className="font-semibold text-amber-600">{fmt(totalInterest)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Total Payable</span><span className="font-bold">{fmt(totalPayable)}</span></div>
            </div>
            <Link to="/register" className="block w-full text-center bg-bank-700 hover:bg-bank-900 text-white py-3 rounded-xl text-xs font-bold transition">
              Apply for This Loan
            </Link>
          </div>
        </div>
      </section>

      {/* Customer Stories Auto-Slider + Trust Pillars */}
      <section id="trust" className="max-w-7xl mx-auto px-4 sm:px-8 pb-16 space-y-10">
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-bank-700 dark:text-blue-400 text-xs font-bold uppercase tracking-wider">
              <Quote className="w-4 h-4" /> Trusted by 50,000+ Customers
            </div>
            <p className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
              “{review.quote}”
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <strong className="text-slate-900">{review.name}</strong> • {review.role}, {review.city}
              <span className="flex items-center gap-0.5 text-amber-500 ml-2">
                {[...Array(5)].map((_, idx) => <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setReviewIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setReviewIdx((i) => (i + 1) % TESTIMONIALS.length)}
              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: 'Multi-Layer Security', desc: 'OTP for high-value transfers, 3-strike PIN protection, and real-time anomaly alerts keep your funds safe.' },
            { icon: Award, title: 'Transparent Banking', desc: 'Zero hidden charges, instant official receipts on every transfer, and exportable PDF & CSV statements.' },
            { icon: Headphones, title: '24×7 AI & Human Support', desc: 'Get instant answers from our AI Banking Assistant or raise service tickets for cheque books & requests.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                <Icon className="w-7 h-7 text-bank-700 dark:text-blue-400 mb-3" />
                <h4 className="font-bold text-slate-900 text-base">{item.title}</h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Enterprise Bank Footer */}
      <footer className="bg-bank-950 text-slate-400 pt-14 pb-10 px-4 sm:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-white/10 text-xs">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <BankLogo size={36} lightText subtitle="Ltd. • Est. Digital" />
            <p className="leading-relaxed text-slate-400">
              Trusted digital & personal banking designed for speed, safety, and long-term wealth growth.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">Products</p>
            <p><a href="#accounts" className="hover:text-white">Digital Savings Account</a></p>
            <p><a href="#accounts" className="hover:text-white">Corporate Salary Account</a></p>
            <p><a href="#loans" className="hover:text-white">Fixed & Recurring Deposits</a></p>
            <p><a href="#loans" className="hover:text-white">Home & Personal Loans</a></p>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">Services</p>
            <p><Link to="/login" className="hover:text-white">NetBanking Login</Link></p>
            <p><Link to="/register" className="hover:text-white">Open Account Online</Link></p>
            <p><a href="#calculator" className="hover:text-white">Loan EMI Calculator</a></p>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">Registered Office</p>
            <p className="flex items-start gap-1.5"><Building2 className="w-3.5 h-3.5 mt-0.5 shrink-0" /> Tower A, Connaught Place, New Delhi 110001</p>
            <p>Toll-Free: 1800-209-4500</p>
            <p>care@ajeetbank.com</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} Ajeet Bank Ltd. All Rights Reserved.</p>
          <p>Always verify SSL padlock before entering NetBanking credentials.</p>
        </div>
      </footer>
    </div>
  );
}
