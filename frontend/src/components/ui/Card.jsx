import React from 'react';

export default function Card({ children, className = '', header, subtle = false }) {
  return (
    <div className={`rounded-2xl p-6 ${subtle ? 'bg-gradient-to-tr from-white/3 via-white/2 to-transparent' : 'bg-slate-800/40'} border border-slate-700 shadow-sm ${className}`}>
      {header && <div className="mb-4 text-sm text-slate-400 font-black uppercase tracking-wider">{header}</div>}
      {children}
    </div>
  );
}
