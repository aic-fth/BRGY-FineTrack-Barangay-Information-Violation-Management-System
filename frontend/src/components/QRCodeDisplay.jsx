import React from 'react';
// qrcode.react not installed; using placeholder
// import { QRCodeSVG } from 'qrcode.react';

const QRCodeDisplay = ({ requestId, size = 128 }) => {
  const verifyUrl = `${window.location.origin}/api/verify/${requestId}`;

  return (
    <div className="inline-flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
      <div style={{ width: size, height: size }} className="bg-slate-100 rounded flex items-center justify-center text-xs text-slate-400">
        QR Placeholder
      </div>
      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Scan to Verify</p>
    </div>
  );
};

export default QRCodeDisplay;

