import React from 'react';
import { Mail, Phone, User } from 'lucide-react';

// ============================================
// INCIDENT CARD with Resident Details
// ============================================

const IncidentCard = ({ incident, role, onUpdate }) => {
  // Vibrant Arcade Glow Styles (No Pink)
  const glowStyles = {
    'Pending Approval': 'border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.4)] text-orange-400',
    'Awaiting Payment': 'border-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.4)] text-cyan-400',
    'Closed/Settled': 'border-green-500 shadow-[0_0_12px_rgba(74,222,128,0.4)] text-green-400'
  };

  const style = glowStyles[incident.status] || 'border-gray-500 text-gray-400';
  const borderClass = style.split(' ')[0];
  const textClass = style.split(' ').slice(1).join(' ');

  const resident = incident.Resident || {};

  return (
    <div className={`bg-[#121620] border p-6 rounded-xl mb-4 transition-all duration-300 ${borderClass} hover:brightness-125`}>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          {/* Violation Type */}
          <h3 className="text-xl font-bold text-white mb-3 tracking-wide">
            {incident.ViolationType?.type_name || incident.violation_type || 'Violation'}
          </h3>

          {/* Resident Details Section */}
          <div className="bg-[#0a0d14] rounded-lg p-4 mb-4 border border-gray-700">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-4 h-4 text-cyan-400" />
              <p className="text-gray-300 text-sm font-semibold">{resident.full_name || 'Unknown Resident'}</p>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <Phone className="w-4 h-4 text-cyan-400" />
              <p className="text-gray-400 text-sm">{resident.contact_no || 'N/A'}</p>
            </div>
            {resident.email && (
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-cyan-400" />
                <p className="text-gray-400 text-sm">{resident.email}</p>
              </div>
            )}
          </div>

          {/* Incident Details */}
          <p className="text-gray-400 text-sm">
            Resident ID: <span className="text-cyan-300 font-mono">{incident.resident_id}</span>
          </p>
          <p className="text-gray-500 text-xs mt-2">
            {incident.severity === 'Minor' ? '🔵 Minor Violation (Auto-Approved)' : '🟠 Major Violation (Pending)'}
          </p>
        </div>
        <span className={`px-4 py-1 rounded-full border text-xs font-black uppercase whitespace-nowrap ml-4 ${borderClass} ${textClass}`}>
          {incident.status}
        </span>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {/* CAPTAIN ONLY: Approve 'Pending Approval' cases */}
        {role === 'captain' && incident.status === 'Pending Approval' && (
          <button 
            onClick={() => onUpdate(incident.violation_id, 'Awaiting Payment', 'None')}
            className="bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 px-6 rounded transition-all shadow-[0_0_10px_rgba(249,115,22,0.5)]"
          >
            APPROVE CASE
          </button>
        )}

        {/* TREASURER / TANOD: Mark as Paid */}
        {(role === 'treasurer' || role === 'tanod') && incident.status === 'Awaiting Payment' && (
          <button 
            onClick={() => onUpdate(incident.violation_id, 'Closed/Settled', 'Cash')}
            className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-6 rounded transition-all shadow-[0_0_10px_rgba(34,211,238,0.5)]"
          >
            MARK PAID (CASH)
          </button>
        )}

        {/* TREASURER ONLY: Process Online Payment */}
        {role === 'treasurer' && incident.status === 'Awaiting Payment' && (
          <button 
            onClick={() => onUpdate(incident.violation_id, 'Closed/Settled', 'Online')}
            className="border border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-black font-bold py-2 px-6 rounded transition-all"
          >
            PROCESS ONLINE PAY
          </button>
        )}
      </div>
    </div>
  );
};

export default IncidentCard;
