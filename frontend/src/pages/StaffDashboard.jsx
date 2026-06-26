import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, Users, ShieldAlert, LogOut, Bell, Search, 
  ChevronRight, Plus, CheckCircle2, FileCheck, Settings, 
  UserPlus, Filter, MoreVertical, RotateCcw, Radio, 
  ShieldCheck, History, Zap, Lock, ChevronLeft, 
  Download, ArrowRight, Star, Calendar, XCircle, Clock,
  MapPin, User, FileText, Info, Megaphone, Trash2, Edit3, Eye,
  CheckSquare, Activity, AlertTriangle, TrendingUp
} from 'lucide-react';
import api from '../utils/api';
import { getSocket } from '../utils/socket';
import ResidentDetailModal from '../components/ResidentDetailModal';



const INITIAL_ANNOUNCEMENTS = [
  { id: 1, title: "Community Clean-up Drive", content: "Join us this Saturday for our monthly clean-up drive starting at 6 AM.", date: "May 5, 2026", category: "Event", priority: "Normal" },
  { id: 2, title: "Water Service Interruption", content: "Scheduled maintenance by PrimeWater on Zone 4 from 1PM to 5PM.", date: "May 3, 2026", category: "Alert", priority: "High" },
];

const formatViolationCase = (violation) => {
  const resident = violation.Resident || {};
  const type = violation.ViolationType || {};
  const date = violation.violation_date ? new Date(violation.violation_date).toLocaleDateString() : 'N/A';
  const severity = violation.severity === 'Major' ? 'High' : 'Low';
  const residentName = resident.full_name || violation.resident_name || `Resident #${violation.resident_id}`;
  const residentContact = resident.contact_no || violation.contact_no || 'Unavailable';
  const residentAddress = resident.address || violation.address || 'No address on file';

  return {
    id: `VIO-${violation.violation_id}`,
    rawId: violation.violation_id,
    type: type.type_name || 'Violation',
    resident: residentName,
    residentId: violation.resident_id,
    date,
    status: violation.status || 'Pending Approval',
    severity,
    contact: residentContact,
    address: residentAddress,
    history: [
      `${type.type_name || 'Violation'} filed`,
      `Status set to ${violation.status || 'Pending Approval'}`,
      `Severity marked ${violation.severity || severity}`
    ]
  };
};

export default function App({ user, updateUser, onLogout }) {
  const [activeView, setActiveView] = useState('Overview');
  const [cases, setCases] = useState([]);
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCase, setSelectedCase] = useState(null);
  const [residentProfile, setResidentProfile] = useState(null);
  const [statusDraft, setStatusDraft] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [violationTypes, setViolationTypes] = useState([]);
  const [residentSearch, setResidentSearch] = useState('');
  const [residentResults, setResidentResults] = useState([]);
  const [registrySearch, setRegistrySearch] = useState('');
  const [residents, setResidents] = useState([]);
  const [residentNotice, setResidentNotice] = useState('');
  const [selectedResident, setSelectedResident] = useState(null);
  const [selectedResidentId, setSelectedResidentId] = useState(null);
  const [showResidentDropdown, setShowResidentDropdown] = useState(false);
  const [reports, setReports] = useState([]);
  const [violationForm, setViolationForm] = useState({
    type_id: '',
    violation_date: new Date().toISOString().slice(0, 10)
  });
  const [violationNotice, setViolationNotice] = useState('');
  const [isFilingViolation, setIsFilingViolation] = useState(false);
  
  // Real-time Checklist Logic
  const [manualTasks, setManualTasks] = useState([
    { id: 'm1', text: "Conduct Perimeter Walk (Zone 1)", completed: false, type: 'manual' }
  ]);

  const dynamicTasks = [
    ...manualTasks,
    ...cases.filter(c => normalizeStatus(c.status) === 'pending approval').map(c => ({
      id: `c-${c.id}`,
      text: `Resolve Blotter: ${c.id} (${c.type})`,
      completed: false,
      type: 'case'
    }))
  ];

  const statusBuckets = useMemo(() => {
    return cases.reduce((acc, item) => {
      const key = normalizeStatus(item.status);
      if (!acc[key]) acc[key] = 0;
      acc[key] += 1;
      return acc;
    }, { 'pending approval': 0, 'awaiting payment': 0, 'closed/settled': 0 });
  }, [cases]);

  const topViolationTypes = useMemo(() => {
    const grouped = {};
    for (const item of cases) {
      grouped[item.type] = (grouped[item.type] || 0) + 1;
    }
    return Object.entries(grouped)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [cases]);

  const topResidents = useMemo(() => {
    const grouped = {};
    for (const item of cases) {
      const key = `${item.residentId}::${item.resident}`;
      grouped[key] = (grouped[key] || 0) + 1;
    }
    return Object.entries(grouped)
      .map(([key, count]) => {
        const [, residentName] = key.split('::');
        return { residentName, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [cases]);

  const availableStatusOptions = useMemo(() => {
    if (!selectedCase) return [];
    const current = normalizeStatus(selectedCase.status);

    if (user?.role === 'captain') {
      if (current === 'pending approval') return ['Awaiting Payment'];
      if (current === 'awaiting payment') return ['Pending Approval'];
      return [];
    }

    if (user?.role === 'tanod') {
      if (current === 'awaiting payment') return ['Pending Approval'];
      return [];
    }

    return [];
  }, [selectedCase, user?.role]);

  const filteredResidents = residents.filter((resident) => {
    const term = registrySearch.trim().toLowerCase();
    if (!term) return true;
    return [resident.full_name, resident.contact_no, resident.email, resident.address, resident.resident_id]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(term);
  });

  const openResidentProfile = (caseItem) => {
    const linkedResident = residents.find((resident) => Number(resident.resident_id) === Number(caseItem.residentId));
    setResidentProfile({
      resident_id: linkedResident?.resident_id || caseItem.residentId,
      full_name: linkedResident?.full_name || caseItem.resident || 'Resident',
      contact_no: linkedResident?.contact_no || caseItem.contact || 'Unavailable',
      email: linkedResident?.email || 'No email',
      address: linkedResident?.address || caseItem.address || 'No address on file'
    });
  };

  // Handlers
  const toggleTask = (id) => {
    setManualTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const loadResidents = async () => {
    try {
      const response = await api.get('/residents');
      setResidents(Array.isArray(response.data) ? response.data : []);
      setResidentNotice('');
    } catch (error) {
      console.error('Failed to load residents:', error);
      setResidents([]);
      setResidentNotice('Unable to load resident registry right now.');
    }
  };

  const loadViolations = async () => {
    try {
      const response = await api.get('/violations');
      const rows = response.data || [];
      const formatted = rows.map(formatViolationCase);
      setCases(formatted);
      setSelectedCase(prev => {
        if (!prev) return formatted[0] || null;
        return formatted.find(item => item.id === prev.id) || formatted[0] || null;
      });
    } catch (error) {
      console.error('Failed to load violations:', error);
    }
  };

  const updateCaseStatus = async () => {
    if (!selectedCase || !selectedCase.rawId || !statusDraft) return;
    setStatusSaving(true);
    setStatusNotice('');
    try {
      await api.put(`/violations/${selectedCase.rawId}/status`, {
        status: statusDraft,
        payment_method: 'None',
        updated_by_role: user?.role || 'tanod'
      });
      setStatusNotice(`Status updated to ${statusDraft}.`);
      await loadViolations();
    } catch (error) {
      setStatusNotice(error.response?.data?.error || 'Failed to update status.');
    } finally {
      setStatusSaving(false);
    }
  };

  const handleFileViolation = async (event) => {
    event.preventDefault();

    if (!selectedResident || !violationForm.type_id || !violationForm.violation_date) {
      setViolationNotice('Select a resident, violation type, and date first.');
      return;
    }

    setIsFilingViolation(true);
    setViolationNotice('');

    try {
      const response = await api.post('/violations', {
        resident_id: selectedResident.resident_id,
        type_id: Number(violationForm.type_id),
        violation_date: violationForm.violation_date
      });

      setViolationNotice(response.data?.message || 'Violation filed and resident notified.');
      setResidentSearch('');
      setResidentResults([]);
      setSelectedResident(null);
      setViolationForm({
        type_id: violationTypes[0]?.type_id ? String(violationTypes[0].type_id) : '',
        violation_date: new Date().toISOString().slice(0, 10)
      });
      await loadViolations();
    } catch (error) {
      setViolationNotice(error.response?.data?.error || 'Unable to file violation right now.');
    } finally {
      setIsFilingViolation(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      if (typeof onLogout === 'function') {
        onLogout();
      } else if (typeof updateUser === 'function') {
        updateUser(null);
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('authUser');
        window.location.href = '/';
      }
    }
  };

  useEffect(() => {
    const fetchHeavyData = async () => {
      try {
        const [casesRes, typeRes, residentsRes, reportsRes] = await Promise.all([
          api.get('/violations'),
          api.get('/violations/types/all'),
          api.get('/residents'),
          api.get('/reports').catch(() => ({ data: [] }))
        ]);
        
        const formattedCases = Array.isArray(casesRes.data) 
          ? casesRes.data.map(formatViolationCase)
          : [];
        setCases(formattedCases);
        
        if (Array.isArray(typeRes.data)) {
          setViolationTypes(typeRes.data);
          if (typeRes.data.length > 0) {
            setViolationForm(prev => ({ ...prev, type_id: String(typeRes.data[0].type_id) }));
          }
        }
        if (Array.isArray(residentsRes.data)) {
          setResidents(residentsRes.data);
          setResidentResults(residentsRes.data);
        }
        if (Array.isArray(reportsRes.data)) setReports(reportsRes.data);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      }
    };

    fetchHeavyData();

    // Load announcements from API
    api.get('/announcements').then(res => {
      if (Array.isArray(res.data)) setAnnouncements(res.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const refreshViolations = async () => {
      await loadResidents();
      await loadViolations();
    };

    const addNotification = (notif) => {
      setNotifications(prev => [{ ...notif, id: Date.now(), read: false, time: new Date() }, ...prev].slice(0, 50));
      setUnreadCount(c => c + 1);
    };

    const handleViolationCreated = async (data) => {
      await refreshViolations();
      addNotification({
        type: 'violation',
        icon: '🚨',
        title: 'New Blotter Filed',
        message: data?.type_name ? `${data.type_name} recorded` : 'A new violation was filed.'
      });
    };

    const handlePaymentCompleted = async (data) => {
      await refreshViolations();
      addNotification({
        type: 'payment',
        icon: '✅',
        title: 'Payment Completed',
        message: data?.resident_name ? `${data.resident_name} settled their case` : 'A case was marked as settled.'
      });
    };

    const handleAnnouncement = (data) => {
      setAnnouncements(prev => {
        const exists = prev.some(a => a.id === data.id);
        return exists ? prev : [data, ...prev];
      });
      addNotification({
        type: 'announcement',
        icon: '📢',
        title: 'New Announcement',
        message: data?.title || 'A new announcement was published.'
      });
    };

    const handleSystemAlert = (data) => {
      if (data.title === 'New Incident Report' || data.title === 'Report Update') {
          api.get('/reports').then(res => setReports(Array.isArray(res.data) ? res.data : [])).catch(() => {});
        }
      addNotification({
        type: 'system',
        icon: '🔔',
        title: data?.title || 'System Alert',
        message: data?.message || 'System notification received.'
      });
    };

    const handleViolationUpdated = async (data) => {
      if (data?.status === 'Rejected') {
        // Violation was rejected/dismissed — remove it from local state
        setCases(prev => prev.filter(c => c.rawId !== data.violation_id));
      } else {
        await refreshViolations();
      }
      addNotification({
        type: 'violation',
        icon: '📋',
        title: 'Case Updated',
        message: data?.status ? `Violation #${data.violation_id} → ${data.status}` : 'A violation was updated.'
      });
    };

    const handleAnnouncementDeleted = ({ id }) => {
      if (!id) return;
      setAnnouncements(prev => prev.filter(a => String(a.announcement_id || a.id) !== String(id)));
    };

    const handleResidentRegistered = (data) => {
      // Refresh residents list when a new resident signs up
      api.get('/residents').then(res => {
        if (Array.isArray(res.data)) {
          setResidents(res.data);
          setResidentResults(res.data);
        }
      }).catch(() => {});
      addNotification({
        type: 'system',
        icon: '👤',
        title: 'New Resident',
        message: data?.full_name ? `${data.full_name} registered` : 'A new resident has registered.'
      });
    };

    socket.on('violation_created', handleViolationCreated);
    socket.on('violation_updated', handleViolationUpdated);
    socket.on('payment_completed', handlePaymentCompleted);
    socket.on('announcement_published', handleAnnouncement);
    socket.on('announcement_deleted', handleAnnouncementDeleted);
    socket.on('system_alert', handleSystemAlert);
    socket.on('resident_registered', handleResidentRegistered);

    return () => {
      socket.off('violation_created', handleViolationCreated);
      socket.off('violation_updated', handleViolationUpdated);
      socket.off('payment_completed', handlePaymentCompleted);
      socket.off('announcement_published', handleAnnouncement);
      socket.off('announcement_deleted', handleAnnouncementDeleted);
      socket.off('system_alert', handleSystemAlert);
      socket.off('resident_registered', handleResidentRegistered);
    };
  }, []);


  useEffect(() => {
    const query = residentSearch.trim().toLowerCase();

    if (selectedResident && residentSearch.trim() === selectedResident.full_name) {
      setResidentResults([]);
      return;
    }

    if (query.length === 0) {
      setResidentResults(residents);
      return;
    }

    const filtered = residents.filter(r => 
      (r.full_name && r.full_name.toLowerCase().includes(query)) ||
      (r.contact_no && r.contact_no.includes(query))
    );
    
    setResidentResults(filtered);
  }, [residentSearch, selectedResident, residents]);



  useEffect(() => {
    setStatusDraft(selectedCase?.status || '');
    setStatusNotice('');
    setCorrectionReason('');
  }, [selectedCase?.id]);

  return (
    <div className="flex h-screen bg-[radial-gradient(circle_at_top,_#f8fcff_0%,_#f8fafc_48%,_#eef2f7_100%)] text-slate-900 font-sans overflow-hidden">
      
      {/* --- SIDEBAR --- */}
        <aside className="w-[260px] border-r border-slate-200 bg-white flex flex-col z-20 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.45)] animate-in slide-in-from-left-4 duration-300">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white"><Zap size={14} fill="currentColor"/></div>
              <p className="text-[10px] font-black tracking-[0.2em] text-blue-600 uppercase">FineTrack Staff</p>
            </div>
            <h1 className="text-lg font-bold leading-tight">Operations Portal</h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">Live case handling and resident updates synced across roles.</p>
          </div>

          <nav className="flex-1 px-4 space-y-1">
            <p className="px-4 text-[10px] font-black tracking-widest text-slate-400 uppercase mt-4 mb-2">Main Menu</p>
            <NavItem icon={<LayoutDashboard size={18}/>} label="Overview" active={activeView === 'Overview'} onClick={() => setActiveView('Overview')} />
            <NavItem icon={<ShieldAlert size={18}/>} label="Blotter & Cases" active={activeView === 'Blotter'} onClick={() => setActiveView('Blotter')} />
            <NavItem icon={<AlertTriangle size={18}/>} label="Incident Reports" active={activeView === 'Incidents'} onClick={() => setActiveView('Incidents')} />
            <NavItem icon={<Users size={18}/>} label="Resident Registry" active={activeView === 'Registry'} onClick={() => setActiveView('Registry')} />
          </nav>

          <div className="p-4 mt-auto">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {(user?.full_name || user?.username || 'T').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 overflow-hidden">
                     <p className="text-xs font-bold truncate">{user?.full_name || user?.username || 'Barangay Tanod'}</p>
                     <p className="text-[10px] text-slate-400">Barangay Tanod</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="rounded-lg p-1 text-slate-300 transition-colors hover:bg-red-50 hover:text-red-500"
                  >
                    <LogOut size={16} />
                  </button>
               </div>
            </div>
          </div>
        </aside>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        
        {/* Header */}
        <header className="h-16 px-8 flex items-center justify-between border-b bg-white/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="text-slate-400">Portal</span>
            <ChevronRight size={14} className="text-slate-300" />
            <span className="font-bold text-blue-600">{activeView}</span>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-1 text-[10px] font-black px-3 py-1 rounded-full border text-emerald-500 bg-emerald-50 border-emerald-100">
                <div className="w-1.5 h-1.5 rounded-full animate-pulse bg-emerald-500"></div>
                LIVE SYNC
             </div>
             <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
               Civic operations
             </div>
             {/* Notification Bell */}
             <div className="relative">
               <button
                 onClick={() => { setShowNotifications(v => !v); setUnreadCount(0); setNotifications(prev => prev.map(n => ({ ...n, read: true }))); }}
                 className="relative p-2 rounded-xl hover:bg-slate-100 transition-all"
               >
                 <Bell size={18} className="text-slate-600" />
                 {unreadCount > 0 && (
                   <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>
                 )}
               </button>
               {showNotifications && (
                 <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-3xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                   <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                     <p className="text-xs font-black uppercase tracking-widest text-slate-700">Notifications</p>
                     <button onClick={() => setNotifications([])} className="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition-all">Clear all</button>
                   </div>
                   <div className="max-h-80 overflow-y-auto">
                     {notifications.length === 0 ? (
                       <div className="py-10 text-center">
                         <Bell size={24} className="mx-auto text-slate-200 mb-2" />
                         <p className="text-xs text-slate-400">No notifications yet</p>
                       </div>
                     ) : notifications.map(n => (
                       <div key={n.id} className={`px-5 py-3 border-b border-slate-50 flex gap-3 items-start ${n.read ? '' : 'bg-blue-50/50'}`}>
                         <span className="text-base mt-0.5">{n.icon}</span>
                         <div className="flex-1 min-w-0">
                           <p className="text-xs font-bold text-slate-800">{n.title}</p>
                           <p className="text-[11px] text-slate-500 mt-0.5 truncate">{n.message}</p>
                           <p className="text-[9px] text-slate-400 mt-1">{n.time ? new Date(n.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                         </div>
                         {!n.read && <div className="w-2 h-2 rounded-full bg-blue-500 mt-1 flex-shrink-0"></div>}
                       </div>
                     ))}
                   </div>
                 </div>
               )}
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-8">
          
          {/* VIEW: OVERVIEW */}
          {activeView === 'Overview' && (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="font-black tracking-tighter italic text-4xl">Tanod Operations Hub</h1>
                  <p className="text-slate-500 font-medium">Live case handling, resident sync, and approval workflow visibility.</p>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                <MetricCard label="Active Blotters" value={cases.filter(c => normalizeStatus(c.status) !== 'closed/settled').length} sub="Needs action" icon={<ShieldAlert className="text-rose-600"/>} trend="Critical" />
                <MetricCard label="Live Broadcasts" value={announcements.length} sub="Zone-wide" icon={<Megaphone className="text-blue-600"/>} trend="Active" />
                <MetricCard label="Staff on Duty" value="12" sub="Brgy. Personnel" icon={<Users className="text-emerald-600"/>} trend="Verified" />
                <MetricCard label="Residents with Cases" value={new Set(cases.map(c => c.residentId)).size} sub="Tracked Residents" icon={<User className="text-indigo-600"/>} trend="Live" />
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                
                <div className="lg:col-span-2 space-y-8">
                   <div className="bg-white border border-slate-200 rounded-[32px] p-8 shadow-sm">
                      <div className="flex justify-between items-center mb-6">
                         <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400">Case Status Pipeline</h3>
                         <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded tracking-tighter">LIVE FEED</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                         <ZoneStat label="Pending Approval" status="Needs captain review" count={String(statusBuckets['pending approval'] || 0)} color="bg-amber-500" />
                         <ZoneStat label="Awaiting Payment" status="For settlement" count={String(statusBuckets['awaiting payment'] || 0)} color="bg-blue-500" />
                         <ZoneStat label="Closed / Settled" status="Completed" count={String(statusBuckets['closed/settled'] || 0)} color="bg-emerald-500" />
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="bg-white border border-slate-200 rounded-[32px] p-6">
                       <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400 mb-5">Top Violation Types</h3>
                       <div className="space-y-4">
                         {topViolationTypes.length === 0 ? (
                           <p className="text-xs text-slate-400">No violation records yet.</p>
                         ) : topViolationTypes.map((row) => (
                           <div key={row.type} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                             <p className="text-xs font-bold text-slate-800">{row.type}</p>
                             <span className="text-[10px] font-black text-blue-600">{row.count}</span>
                           </div>
                         ))}
                       </div>
                     </div>

                     <div className="bg-white border border-slate-200 rounded-[32px] p-6">
                       <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400 mb-5">Resident Watchlist</h3>
                       <div className="space-y-4">
                         {topResidents.length === 0 ? (
                           <p className="text-xs text-slate-400">No residents with incidents yet.</p>
                         ) : topResidents.map((row) => (
                           <div key={row.residentName} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                             <p className="text-xs font-bold text-slate-800">{row.residentName}</p>
                             <span className="text-[10px] font-black text-rose-600">{row.count} cases</span>
                           </div>
                         ))}
                       </div>
                     </div>
                   </div>

                   <div className="bg-white border border-slate-200 rounded-[32px] p-8">
                      <div className="flex justify-between items-center mb-6">
                         <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400">Operational Timeline</h3>
                      </div>
                      <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-px before:bg-slate-100">
                         <ActivityItem icon={<ShieldAlert size={14}/>} color="bg-rose-100 text-rose-600" title="New Blotter Logged" time="2 mins ago" desc="Physical Altercation reported in Zone 1." />
                         <ActivityItem icon={<Megaphone size={14}/>} color="bg-blue-100 text-blue-600" title="Announcement Live" time="1 hour ago" desc="Water interruption alert broadcasted." />
                      </div>
                   </div>
                </div>

                {/* REAL-TIME CHECKLIST SIDEBAR */}
                  <div className="space-y-8">
                    <div className="bg-slate-900 rounded-[32px] p-8 text-white sticky top-24">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400">Shift Checklist</h3>
                            <p className="text-[10px] text-blue-400 font-bold mt-1 uppercase">Automated Real-time queue</p>
                          </div>
                          <CheckSquare size={20} className="text-blue-400"/>
                        </div>
                        <div className="space-y-3">
                          {dynamicTasks.map(task => (
                            <button 
                              key={task.id} 
                              onClick={() => task.type === 'manual' && toggleTask(task.id)} 
                              className={`w-full flex items-start gap-3 p-3 rounded-xl border transition-all text-left ${task.completed ? 'bg-white/5 border-transparent opacity-50' : 'bg-white/10 border-white/10 hover:bg-white/20'}`}
                            >
                                <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${task.completed ? 'bg-blue-500 border-blue-500' : 'border-white/30'}`}>
                                  {task.completed && <CheckCircle2 size={12}/>}
                                </div>
                                <div>
                                  <span className="text-[11px] font-bold block leading-tight">{task.text}</span>
                                  {task.type !== 'manual' && (
                                    <span className="text-[9px] text-blue-400 uppercase font-black tracking-tighter mt-1 block">Pending Action Required</span>
                                  )}
                                </div>
                            </button>
                          ))}
                          
                          {dynamicTasks.length === 0 && (
                            <div className="py-8 text-center">
                              <p className="text-xs text-slate-500 italic">No pending operational tasks.</p>
                            </div>
                          )}
                        </div>
                        <button className="w-full mt-4 py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase text-slate-400 hover:text-white transition-all">
                          Manage Manual Tasks
                        </button>
                    </div>
                  </div>
              </div>
            </div>
          )}

          {/* VIEW: ANNOUNCEMENTS — Read-only for Tanod (Captain manages creation) */}
          {activeView === 'Announcements' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
               <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight">Community Broadcasts</h2>
                    <p className="text-slate-500 mt-1">Active announcements published by the Barangay Captain.</p>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 border border-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest">
                    <Lock size={12}/> Captain-managed
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {announcements.length === 0 ? (
                    <div className="col-span-3 py-16 text-center">
                      <Megaphone size={32} className="mx-auto text-slate-200 mb-4" />
                      <p className="text-sm text-slate-400 font-medium">No announcements yet.</p>
                      <p className="text-xs text-slate-400 mt-1">The Barangay Captain will publish announcements here.</p>
                    </div>
                  ) : announcements.map((ann) => (
                    <div key={ann.id} className="bg-white border border-slate-200 rounded-[32px] p-8 flex flex-col hover:shadow-xl transition-all">
                       <div className="flex justify-between items-start mb-4">
                          <div className={`p-3 rounded-2xl ${ann.priority === 'High' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
                             <Megaphone size={20}/>
                          </div>
                       </div>
                       <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                             <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${ann.priority === 'High' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-slate-50 text-slate-400 border-slate-100'}`}>
                               {ann.priority} Priority
                             </span>
                             <span className="text-[9px] text-slate-400 font-bold">{ann.date}</span>
                          </div>
                          <h3 className="font-bold text-lg mb-2">{ann.title}</h3>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">{ann.content}</p>
                       </div>
                       <div className="mt-6 pt-6 border-t border-slate-50 flex items-center">
                          <span className="text-[10px] font-black text-blue-600 tracking-tighter uppercase flex items-center gap-1">
                            <Activity size={12}/> Zone-wide broadcast
                          </span>
                       </div>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {/* BLOTTER VIEW */}
          {activeView === 'Blotter' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
               <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight">Case History Management</h2>
                    <p className="text-slate-500 mt-1">Detailed history of resident violations and blotters.</p>

                  </div>
               </div>


               <form onSubmit={handleFileViolation} className="bg-white border border-slate-200 rounded-[32px] p-6 shadow-sm">
                 <div className="flex flex-col gap-2 mb-6">
                   <div className="flex items-center gap-2 text-blue-600">
                     <ShieldAlert size={18} />
                     <p className="text-[10px] font-black uppercase tracking-[0.22em]">File a Violation</p>
                   </div>
                   <h3 className="text-xl font-black tracking-tight">Search resident and record violation</h3>
                 </div>

                 <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr_0.7fr_auto] gap-4 items-end">
                   <div className="relative">
                     <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Resident Name</label>
                     <div className="relative">
                       <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                       <input
                         value={residentSearch}
                         onFocus={() => setShowResidentDropdown(true)}
                         onBlur={() => setTimeout(() => setShowResidentDropdown(false), 200)}
                         onChange={(event) => {
                           setResidentSearch(event.target.value);
                           setSelectedResident(null);
                           setShowResidentDropdown(true);
                         }}
                         placeholder="Type resident name or contact number"
                         className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-semibold outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                       />
                     </div>

                     {showResidentDropdown && residentResults.length > 0 && (
                       <div className="absolute z-40 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                         {residentResults.map((resident) => (
                           <button
                             key={resident.resident_id}
                             type="button"
                             onMouseDown={(e) => {
                               e.preventDefault();
                               setSelectedResident(resident);
                               setResidentSearch(resident.full_name);
                               setShowResidentDropdown(false);
                             }}
                             className="w-full px-4 py-3 text-left transition-colors hover:bg-blue-50"
                           >
                             <p className="text-sm font-bold text-slate-900">{resident.full_name}</p>
                             <p className="text-[11px] text-slate-500">{resident.contact_no || 'No contact'} • {resident.address || 'No address'}</p>
                           </button>
                         ))}
                       </div>
                     )}
                   </div>

                   <div>
                     <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Violation Type</label>
                     <select
                       value={violationForm.type_id}
                       onChange={(event) => setViolationForm(prev => ({ ...prev, type_id: event.target.value }))}
                       className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                     >
                       {violationTypes.map((type) => (
                         <option key={type.type_id} value={type.type_id}>
                           {type.type_name} - PHP {Number(type.default_fine || 0).toLocaleString()}
                         </option>
                       ))}
                     </select>
                   </div>

                   <div>
                     <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Date</label>
                     <input
                       type="date"
                       value={violationForm.violation_date}
                       onChange={(event) => setViolationForm(prev => ({ ...prev, violation_date: event.target.value }))}
                       className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                     />
                   </div>

                   <button
                     type="submit"
                     disabled={isFilingViolation}
                     className="rounded-2xl bg-blue-600 px-6 py-3 text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-blue-100 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                   >
                     {isFilingViolation ? 'Filing...' : 'File'}
                   </button>
                 </div>

                 <div className="mt-4 flex flex-wrap items-center gap-3">
                   {selectedResident && (
                     <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700">
                       Selected: {selectedResident.full_name}
                     </span>
                   )}
                   {violationNotice && (
                     <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-600">
                       {violationNotice}
                     </span>
                   )}
                 </div>
               </form>

               <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-4">
                     {cases.length === 0 ? (
                       <div className="rounded-[32px] border border-dashed border-slate-300 bg-white p-10 text-center">
                         <p className="text-sm font-semibold text-slate-700">No case history yet.</p>
                         <p className="text-xs text-slate-500 mt-1">Filed violations will appear here.</p>
                       </div>
                     ) : cases.map((c) => (
                       <div key={c.id} className={`bg-white border rounded-[32px] p-8 hover:shadow-lg transition-all cursor-pointer ${selectedCase?.id === c.id ? 'border-blue-500 ring-4 ring-blue-50' : 'border-slate-200'}`} onClick={() => setSelectedCase(c)}>
                          <div className="flex justify-between items-start mb-6">
                             <div className="flex gap-4 items-center">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${c.severity === 'High' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
                                   <ShieldAlert size={24}/>
                                </div>
                                <div>
                                   <h3 className="font-bold text-lg">{c.type}</h3>
                                   <p className="text-xs text-slate-400 font-mono">{c.id} • {c.date}</p>
                                </div>
                             </div>
                             <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${statusBadgeClass(c.status)}`}>
                               {c.status}
                             </span>
                          </div>
                          
                          <div className="flex items-center gap-4 p-5 bg-slate-50 rounded-2xl border border-slate-100">
                             <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-400 text-xs">
                                {c.resident.charAt(0)}
                             </div>
                             <div className="flex-1">
                                <p className="text-xs font-bold text-slate-900">{c.resident}</p>
                                <span className="text-[10px] text-slate-500 flex items-center gap-1"><MapPin size={10}/> {c.address}</span>
                             </div>
                             <button
                               type="button"
                               onClick={(event) => {
                                 event.stopPropagation();
                                 openResidentProfile(c);
                               }}
                               className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-bold text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
                             >
                               Full Profile
                             </button>
                          </div>
                       </div>
                     ))}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-[32px] p-8 h-fit sticky top-24">
                    <h3 className="font-bold text-sm uppercase tracking-widest text-slate-400 mb-1">Case Timeline View</h3>
                    <p className="text-[10px] text-slate-400 mb-6">Audit trail and workflow history for the selected case. Click a case card to load its full timeline and available actions.</p>
                    {selectedCase ? (
                      <div className="space-y-6">
                        <div className="pb-4 border-b border-slate-100">
                          <p className="text-xs font-black text-blue-600 uppercase mb-1">{selectedCase.id}</p>
                          <h4 className="font-bold text-lg">{selectedCase.type}</h4>
                        </div>

                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-3">
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Workflow Controls</p>
                          <p className="text-[10px] text-slate-500">Current: <span className="font-bold">{selectedCase.status}</span></p>

                          {availableStatusOptions.length > 0 ? (
                            <div className="flex items-center gap-2">
                              <select
                                value={statusDraft}
                                onChange={(event) => setStatusDraft(event.target.value)}
                                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
                              >
                                {availableStatusOptions.map((option) => (
                                  <option key={option} value={option}>{option}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={updateCaseStatus}
                                disabled={statusSaving || !statusDraft || statusDraft === selectedCase.status}
                                className="rounded-xl bg-blue-600 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-white disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {statusSaving ? 'Saving' : 'Apply'}
                              </button>
                            </div>
                          ) : (
                            <p className="text-[10px] font-semibold text-slate-500">
                              No manual status action for this role/case. Closed/Settled is automatic via payment recording.
                            </p>
                          )}

                          {user?.role === 'tanod' ? (
                            <div className="space-y-2 pt-2 border-t border-slate-200">
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Correction Request</p>
                              <textarea
                                value={correctionReason}
                                onChange={(event) => setCorrectionReason(event.target.value)}
                                placeholder="Reason for correction (required)"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
                                rows={2}
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!selectedCase?.rawId) return;
                                  if (!correctionReason.trim()) {
                                    setStatusNotice('Please provide correction reason.');
                                    return;
                                  }
                                  try {
                                    setStatusSaving(true);
                                    await api.patch(`/violations/${selectedCase.rawId}/correct`, {
                                      reason: correctionReason.trim()
                                    });
                                    setCorrectionReason('');
                                    setStatusNotice('Correction sent. Case returned for captain review.');
                                    await loadViolations();
                                  } catch (error) {
                                    setStatusNotice(error.response?.data?.error || 'Correction request failed.');
                                  } finally {
                                    setStatusSaving(false);
                                  }
                                }}
                                disabled={statusSaving}
                                className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-blue-700 disabled:opacity-60"
                              >
                                {statusSaving ? 'Sending' : 'Send Correction'}
                              </button>
                            </div>
                          ) : null}

                          {statusNotice ? <p className="text-[10px] font-bold text-blue-600">{statusNotice}</p> : null}
                        </div>

                        <div className="space-y-6 relative">
                          <div className="absolute left-2.5 top-0 bottom-0 w-px bg-slate-100"></div>
                          {selectedCase.history.map((log, i) => (
                            <div key={i} className="flex gap-4 relative">
                              <div className="w-5 h-5 rounded-full bg-white border-4 border-blue-600 z-10 flex-shrink-0"></div>
                              <div>
                                 <p className="text-xs font-bold text-slate-900">{log}</p>
                                 <p className="text-[9px] text-slate-400 mt-0.5">Logged at 14:30 • Officer PR</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <History size={32} className="mx-auto text-slate-200 mb-4" />
                        <p className="text-xs text-slate-400 px-4">Select a case card to view its complete audit history and timeline.</p>
                      </div>
                    )}
                  </div>
               </div>
            </div>
          )}

          {/* VIEW: INCIDENT REPORTS */}
          {activeView === 'Incidents' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-black tracking-tight">Incident Reports</h2>
                  <p className="text-slate-500 mt-1">Monitor and respond to resident-submitted incident reports in real time.</p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-widest">
                  <Radio size={12} className="animate-pulse"/> Live Feed
                </div>
              </div>

              {/* How it works info banner */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl px-6 py-4 flex gap-3 items-start">
                <Info size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-blue-700">How Incident Reports work</p>
                  <p className="text-[11px] text-blue-600 mt-0.5 leading-relaxed">Residents submit incident reports through their dashboard. Tanods can view all active reports, monitor their status, and update them as <strong>Responding</strong> or <strong>Resolved</strong>. Reports are automatically linked to the relevant resident profile and synced in real time via the live socket connection.</p>
                </div>
              </div>

              {/* Incident reports list — pulled from cases with incident-type statuses */}
              <div className="space-y-4">
                {reports.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-[32px] py-20 text-center">
                    <AlertTriangle size={36} className="mx-auto text-slate-200 mb-4" />
                    <p className="text-sm font-bold text-slate-400">No incident reports at this time.</p>
                    <p className="text-xs text-slate-400 mt-1">Reports filed by residents will appear here automatically.</p>
                  </div>
                ) : reports.map(r => (
                  <div key={r.report_id} className="bg-white border border-slate-200 rounded-[28px] p-6 flex flex-col md:flex-row md:items-center gap-4 hover:shadow-md transition-all">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 bg-blue-100 text-blue-600">
                      <ShieldAlert size={20}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase">RPT-{r.report_id}</span>
                        {r.anonymous && <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Anonymous</span>}
                      </div>
                      <p className="font-bold text-sm text-slate-900">{r.type}</p>
                      <p className="text-xs text-slate-500 mt-1 mb-2">{r.description}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Filed by {r.anonymous ? 'Anonymous Resident' : (r.Resident?.full_name || 'Resident')}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl ${
                        (r.status || '').toLowerCase() === 'resolved' ? 'bg-emerald-50 text-emerald-600' :
                        (r.status || '').toLowerCase() === 'under review' ? 'bg-blue-50 text-blue-600' :
                        'bg-amber-50 text-amber-600'
                      }`}>{r.status}</span>
                      <span className="text-[9px] text-slate-400">{new Date(r.created_at).toLocaleDateString()}</span>
                      
                      {r.status !== 'Resolved' && r.status !== 'Dismissed' && (
                        <div className="flex gap-2 mt-2">
                          <button onClick={() => api.patch(`/reports/${r.report_id}/status`, { status: 'Under Review' }).then(() => api.get('/reports').then(res => setReports(res.data)))} className="text-[9px] font-black uppercase tracking-widest bg-blue-50 hover:bg-blue-100 text-blue-600 px-2 py-1 rounded">Review</button>
                          <button onClick={() => api.patch(`/reports/${r.report_id}/status`, { status: 'Resolved' }).then(() => api.get('/reports').then(res => setReports(res.data)))} className="text-[9px] font-black uppercase tracking-widest bg-emerald-50 hover:bg-emerald-100 text-emerald-600 px-2 py-1 rounded">Resolve</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeView === 'Registry' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-3xl font-black tracking-tight">Resident Registry</h2>
                  <p className="text-slate-500 mt-1">Automatically synced list of registered residents.</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-blue-600">
                    {filteredResidents.length} Residents
                  </div>
                  <button
                    type="button"
                    onClick={loadResidents}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-all hover:border-blue-200 hover:text-blue-600"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {residentNotice && (
                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-700">
                  {residentNotice}
                </div>
              )}

              <div className="rounded-[32px] border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/60 p-6 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Automatic Registry</p>
                    <h3 className="mt-1 text-xl font-black tracking-tight text-slate-900">All Residents</h3>
                  </div>
                  <div className="relative w-full lg:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input
                      value={registrySearch}
                      onChange={(event) => setRegistrySearch(event.target.value)}
                      placeholder="Search name, contact, email, address..."
                      className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm font-semibold outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>
                </div>

                {filteredResidents.length === 0 ? (
                  <div className="p-16 text-center">
                    <Users size={40} className="mx-auto mb-4 text-slate-200" />
                    <p className="text-sm font-semibold text-slate-700">No residents found</p>
                    <p className="mt-1 text-xs text-slate-400">New resident registrations will appear here automatically.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Resident</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Contact</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Records</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredResidents.map((resident) => (
                          <tr key={resident.resident_id} className="transition-colors hover:bg-slate-50">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-xs font-black text-white">
                                  {(resident.full_name || 'R').split(' ').map(part => part.charAt(0)).join('').slice(0, 2)}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-900">{resident.full_name}</p>
                                  <p className="text-[10px] font-mono text-slate-400">RES-{String(resident.resident_id).padStart(4, '0')}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm font-semibold text-slate-700">{resident.contact_no || 'Unavailable'}</p>
                              <p className="text-[10px] text-slate-500 truncate max-w-[150px]">{resident.address || 'No address'}</p>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded text-[10px] font-black ${resident.outstanding > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
                                {resident.violation_count || 0} cases
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {resident.verified ? (
                                <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 uppercase tracking-widest"><CheckCircle2 size={14}/> Verified</span>
                              ) : (
                                <span className="flex items-center gap-1 text-[10px] font-black text-slate-400 uppercase tracking-widest"><Clock size={14}/> Pending</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button onClick={() => setSelectedResidentId(resident.resident_id)} className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                                History
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </main>

      {selectedResidentId && (
        <ResidentDetailModal
          residentId={selectedResidentId}
          darkMode={false}
          onClose={() => setSelectedResidentId(null)}
        />
      )}

      {residentProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setResidentProfile(null)} />
          <div className="relative z-10 w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Resident Profile</p>
                <h3 className="mt-2 text-xl font-black text-slate-900">{residentProfile.full_name}</h3>
              </div>
              <button type="button" onClick={() => setResidentProfile(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <XCircle size={18} />
              </button>
            </div>

            <div className="mt-6 space-y-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Resident ID</p>
                <p className="mt-1 text-sm font-bold text-slate-900">RES-{String(residentProfile.resident_id || '').padStart(4, '0')}</p>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Contact</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{residentProfile.contact_no}</p>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{residentProfile.email}</p>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Address</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{residentProfile.address}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- SUB COMPONENTS ---

const NavItem = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
    <span className={active ? 'text-white' : 'text-slate-400'}>{icon}</span>
    <span className="text-xs font-bold">{label}</span>
  </button>
);

const MetricCard = ({ label, value, sub, icon, trend, large }) => (
  <div className={`bg-white border border-slate-200 p-6 rounded-[28px] shadow-sm hover:shadow-md transition-all group ${large ? 'p-10 border-blue-100 ring-2 ring-blue-50' : ''}`}>
    <div className="flex justify-between items-start mb-4">
      <div className={`p-2 bg-slate-50 rounded-xl group-hover:bg-blue-50 transition-colors ${large ? 'scale-150 transform origin-top-left' : ''}`}>{icon}</div>
      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${trend === 'Critical' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
         {trend}
      </span>
    </div>
    <h3 className={`font-black tracking-tighter mb-1 transition-all ${large ? 'text-6xl my-4' : 'text-3xl'}`}>{value}</h3>
    <p className={`font-bold text-slate-400 uppercase tracking-widest ${large ? 'text-sm' : 'text-[10px]'}`}>{label}</p>
    <p className={`text-slate-400 mt-1 italic ${large ? 'text-xs' : 'text-[10px]'}`}>{sub}</p>
  </div>
);

function normalizeStatus(status) {
  return String(status || '').toLowerCase();
}

function statusBadgeClass(status) {
  const normalized = normalizeStatus(status);
  if (normalized === 'closed/settled') return 'bg-emerald-50 text-emerald-600 border-emerald-100';
  if (normalized === 'awaiting payment') return 'bg-blue-50 text-blue-600 border-blue-100';
  return 'bg-amber-50 text-amber-600 border-amber-100';
}

const ZoneStat = ({ label, status, count, color }) => (
  <div className="space-y-2">
     <div className="flex justify-between items-end">
        <div>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
           <p className={`text-xs font-bold ${status === 'High Alert' ? 'text-rose-600' : 'text-slate-700'}`}>{status}</p>
        </div>
        <span className="text-2xl font-black">{count}</span>
     </div>
     <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{width: `${parseInt(count) * 10}%`}}></div>
     </div>
  </div>
);

const ActivityItem = ({ icon, color, title, time, desc }) => (
  <div className="flex gap-4 relative group">
     <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 z-10 transition-transform group-hover:scale-110 ${color}`}>
        {icon}
     </div>
     <div className="flex-1">
        <div className="flex justify-between items-center mb-0.5">
           <h4 className="text-xs font-bold text-slate-900">{title}</h4>
           <span className="text-[9px] text-slate-400">{time}</span>
        </div>
        <p className="text-[10px] text-slate-500 leading-snug">{desc}</p>
     </div>
  </div>
);

const ViewPlaceholder = ({ icon, label }) => (
  <div className="p-24 text-center bg-white border border-slate-200 rounded-[40px] flex flex-col items-center gap-4">
      <div className="p-6 bg-slate-50 text-slate-200 rounded-full">{icon}</div>
      <p className="font-bold text-slate-400 uppercase tracking-widest text-xs">{label} Loaded</p>
  </div>
);

const DetailTile = ({ label, value }) => (
  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
    <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">{label}</p>
    <p className="text-sm font-bold mt-1 break-words text-slate-900">{value || 'N/A'}</p>
  </div>
);