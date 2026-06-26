import React from 'react';

export default function EmptyState({ title, subtitle, icon }) {
  return (
    <div className="w-full py-12 flex flex-col items-center justify-center text-center">
      <div className="bg-slate-800/30 p-6 rounded-xl border border-slate-700 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-black text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 max-w-xl">{subtitle}</p>
    </div>
  );
}
