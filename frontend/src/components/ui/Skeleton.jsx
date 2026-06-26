import React from 'react';

export default function Skeleton({ className = '', lines = 3 }) {
  return (
    <div className={`animate-pulse space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3 bg-slate-700 rounded-md" />
      ))}
    </div>
  );
}
