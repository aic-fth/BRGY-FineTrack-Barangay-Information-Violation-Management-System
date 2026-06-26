import React, { useState, useEffect } from 'react';
import { 
  X, BadgeCheck, Clock, Phone, MapPin, Mail, 
  AlertTriangle, ShieldAlert, CreditCard, Activity,
  Ban
} from 'lucide-react';
import api from '../utils/api';

const money = (amount) => Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (dateStr) => dateStr ? new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';

export default function ResidentDetailModal({ residentId, onClose, darkMode = false }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!residentId) return;
    
    setLoading(true);
    api.get(`/residents/${residentId}/detail`)
      .then(res => {
        setData(res.data);
      })
      .catch(err => {
        console.error('Failed to fetch resident details:', err);
        setError('Failed to load resident details.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [residentId]);

  const overlayCls = darkMode ? 'bg-black/80' : 'bg-slate-900/60';
  const cardCls = darkMode ? 'bg-[#1a1d26] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const borderCls = darkMode ? 'border-white/5' : 'border-slate-100';
  const glassCls = darkMode ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100';

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm ${overlayCls}`} onClick={onClose}>
      <div 
        className={`relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-[32px] border shadow-2xl overflow-hidden ${cardCls} animate-in zoom-in-95 duration-300`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-8 py-6 border-b flex justify-between items-center ${borderCls}`}>
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-black shrink-0 ${darkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
              {(data?.full_name || 'R').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-black flex items-center gap-2">
                {data?.full_name || 'Loading...'}
                {data?.verified && <BadgeCheck size={18} className="text-emerald-500" />}
              </h2>
              <p className={`text-[10px] font-mono tracking-widest uppercase mt-0.5 ${mutedText}`}>
                RES-{String(residentId).padStart(4, '0')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className={`p-2 rounded-xl transition-colors ${darkMode ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50">
              <Activity className="animate-spin mb-4" size={32} />
              <p className="text-sm font-bold uppercase tracking-widest">Retrieving Records...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 text-rose-500">
              <Ban size={48} className="mb-4 opacity-50" />
              <p className="font-bold">{error}</p>
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className={`p-5 rounded-2xl border ${glassCls}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${mutedText}`}>Violations</p>
                  <p className="text-2xl font-black">{data?.summary?.violation_count || 0}</p>
                </div>
                <div className={`p-5 rounded-2xl border ${glassCls}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${mutedText}`}>Total Fines</p>
                  <p className="text-xl font-black">₱{money(data?.summary?.total_fines)}</p>
                </div>
                <div className={`p-5 rounded-2xl border ${glassCls}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${mutedText}`}>Total Paid</p>
                  <p className="text-xl font-black text-emerald-500">₱{money(data?.summary?.total_paid)}</p>
                </div>
                <div className={`p-5 rounded-2xl border ${glassCls} ${data?.summary?.outstanding > 0 ? (darkMode ? 'border-rose-500/30 bg-rose-500/10' : 'border-rose-200 bg-rose-50') : ''}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${data?.summary?.outstanding > 0 ? 'text-rose-500' : mutedText}`}>Outstanding</p>
                  <p className={`text-xl font-black ${data?.summary?.outstanding > 0 ? 'text-rose-500' : ''}`}>₱{money(data?.summary?.outstanding)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Col: Contact Info */}
                <div className="space-y-4">
                  <h3 className={`text-xs font-black uppercase tracking-widest ${mutedText}`}>Contact Details</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Phone size={16} className={`mt-0.5 ${mutedText}`} />
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-widest ${mutedText}`}>Phone</p>
                        <p className="text-sm font-semibold">{data?.contact_no || 'None'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail size={16} className={`mt-0.5 ${mutedText}`} />
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-widest ${mutedText}`}>Email</p>
                        <p className="text-sm font-semibold">{data?.email || 'None'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin size={16} className={`mt-0.5 ${mutedText}`} />
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-widest ${mutedText}`}>Address</p>
                        <p className="text-sm font-semibold">{data?.address || 'None'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <h3 className={`text-xs font-black uppercase tracking-widest ${mutedText} mb-3`}>Status</h3>
                    {data?.verified ? (
                       <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold ${darkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                         <BadgeCheck size={16} /> Verified Resident
                       </div>
                    ) : (
                       <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold ${darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                         <Clock size={16} /> Pending Verification
                       </div>
                    )}
                  </div>
                </div>

                {/* Right Col: Timeline */}
                <div className="md:col-span-2">
                  <h3 className={`text-xs font-black uppercase tracking-widest ${mutedText} mb-6 flex items-center gap-2`}>
                    <ShieldAlert size={14} /> Case History
                  </h3>
                  
                  {(!data?.violations || data.violations.length === 0) ? (
                    <div className={`p-8 text-center rounded-2xl border border-dashed ${darkMode ? 'border-white/10' : 'border-slate-200'}`}>
                      <p className={`text-sm font-semibold ${mutedText}`}>Clean Record</p>
                      <p className={`text-xs mt-1 ${mutedText}`}>No violations found for this resident.</p>
                    </div>
                  ) : (
                    <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-white/10">
                      {data.violations.map(v => {
                        const fine = v.Fine;
                        const isSettled = v.status === 'Closed/Settled';
                        
                        return (
                          <div key={v.violation_id} className="relative pl-8">
                            <div className={`absolute left-0 top-1 w-[23px] h-[23px] rounded-full border-4 flex items-center justify-center ${cardCls} ${isSettled ? 'border-emerald-500 bg-emerald-500' : 'border-rose-500 bg-rose-500'}`}>
                              <div className="w-2 h-2 rounded-full bg-white" />
                            </div>
                            <div className={`p-4 rounded-2xl border ${glassCls}`}>
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <p className="text-sm font-bold">{v.ViolationType?.type_name || 'Violation'}</p>
                                  <p className={`text-[10px] font-mono mt-0.5 ${mutedText}`}>{formatDate(v.violation_date)}</p>
                                </div>
                                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest ${isSettled ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                  {v.status}
                                </span>
                              </div>
                              
                              {fine && (
                                <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <CreditCard size={14} className={mutedText} />
                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${mutedText}`}>Penalty: ₱{money(fine.amount)}</span>
                                  </div>
                                  
                                  {fine.Payments && fine.Payments.length > 0 && (
                                    <div className="text-right">
                                      <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                        Paid ₱{money(fine.Payments.reduce((acc, p) => acc + Number(p.amount_paid), 0))}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
