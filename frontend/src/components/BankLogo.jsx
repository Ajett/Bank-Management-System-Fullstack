import React from 'react';

export default function BankLogo({ size = 40, showWordmark = true, lightText = false, subtitle = 'Personal & Corporate' }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
        aria-label="Ajeet Bank Logo"
      >
        <defs>
          <linearGradient id="ajbBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id="ajbAccent" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>

        {/* Rounded Shield / Vault Badge */}
        <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#ajbBg)" />
        <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="white" strokeOpacity="0.16" strokeWidth="1.5" />

        {/* Architectural Bank Apex / Stylized 'A' */}
        <path
          d="M24 9L37 35H31.2L24 19.8L16.8 35H11L24 9Z"
          fill="white"
        />
        {/* Emerald Growth Crossbar / Bridge */}
        <path
          d="M17.5 27.5H30.5L28.6 31.8H19.4L17.5 27.5Z"
          fill="url(#ajbAccent)"
        />
        {/* Crown Vault Dot */}
        <circle cx="24" cy="36.5" r="2.2" fill="#fbbf24" />
      </svg>

      {showWordmark && (
        <div>
          <span
            className={`text-lg font-extrabold tracking-tight block leading-none ${
              lightText ? 'text-white' : 'text-bank-950 dark:text-white'
            }`}
          >
            AJEET <span className={lightText ? 'text-emerald-300' : 'text-bank-600 dark:text-emerald-400'}>BANK</span>
          </span>
          {subtitle && (
            <span
              className={`text-[10px] font-semibold uppercase tracking-widest block mt-0.5 ${
                lightText ? 'text-blue-200/80' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
