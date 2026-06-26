import React, { useState, useEffect } from 'react';
import { 
  FileText, CreditCard, Radio, Settings, LogOut, 
  ChevronRight, AlertCircle, CheckCircle2, Clock, 
  X, ShieldAlert, FileSearch, Building, Smartphone, MapPin, Search,
  Megaphone, Calendar, CreditCard as IdCard, Camera, Bell, EyeOff,
  LayoutDashboard, Send, Flame, PhoneCall, Sparkles
} from 'lucide-react';
import api from '../utils/api';
import { getSocket } from '../utils/socket';

const DOCUMENT_TYPE_OPTIONS = [
  { value: 'clearance', label: 'Barangay Clearance' },
  { value: 'residency', label: 'Certificate of Residency' },
  { value: 'indigency', label: 'Certificate of Indigency' },
  { value: 'business', label: 'Business Clearance' }
];

const DOCUMENT_LABELS = DOCUMENT_TYPE_OPTIONS.reduce((labels, option) => {
  labels[option.value] = option.label;
  return labels;
}, {});

const normalizeStatus = (status = 'submitted') => String(status).toLowerCase();
const money = (amount = 0) => Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (value = new Date()) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function ResidentDashboard({ user, updateUser, onLogout }) {
  const residentKey = user?.entity_id || user?.user_id || user?.id || user?.username || 'guest';
  const reportStorageKey = `residentReports:${residentKey}`;
  const [activeView, setActiveView] = useState('overview');
  const [isSimulatingLoad, setIsSimulatingLoad] = useState(false);
  const [violations, setViolations] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('gcash');
  const [paymentModal, setPaymentModal] = useState(null); // { fineId, amount, violationId, type }
  const [announcements, setAnnouncements] = useState([]);
  const [reports, setReports] = useState([]);
  const [reportForm, setReportForm] = useState({
    type: 'Noise Complaint',
    description: '',
    anonymous: false,
    isBlotter: false
  });
  const [profile, setProfile] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.contact_no || '',
    address: user?.address || '',
    photo: user?.photo || null
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [photoUploadLoading, setPhotoUploadLoading] = useState(false);
  const [reportPhotos, setReportPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(`notifications:${residentKey}`) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch { return []; }
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;
  const displayName = profile.name || user?.full_name || user?.username || 'Resident';
  const initials = displayName.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  const residentId = user?.entity_id || user?.resident_id || user?.id || user?.user_id || '—';
  const outstandingTotal = violations
    .filter((item) => item.status === 'unpaid')
    .reduce((sum, item) => sum + Number(item.fine || 0), 0);
  const settledTotal = violations
    .filter((item) => item.status === 'paid')
    .reduce((sum, item) => sum + Number(item.paidAmount || item.fine || 0), 0);
  const unpaidCount = violations.filter((item) => item.status === 'unpaid').length;
  const hubItems = announcements;
  const currentViewTitle = activeView === 'hub' ? 'Community Hub' : activeView === 'ledger' ? 'Ledger & Fines' : activeView === 'settings' ? 'Settings' : activeView === 'id' ? 'My ID' : activeView === 'reports' ? 'Reports' : 'Resident Overview';
  const mobileNavItems = [
    { id: 'overview', label: 'Home', icon: <LayoutDashboard size={19} /> },
    { id: 'ledger', label: 'Ledger', icon: <CreditCard size={19} />, badge: unpaidCount ? String(unpaidCount) : undefined },
    { id: 'reports', label: 'Report', icon: <Megaphone size={19} /> },
    { id: 'id', label: 'ID', icon: <IdCard size={19} /> },
    { id: 'hub', label: 'Hub', icon: <Radio size={19} />, badge: unreadCount ? String(unreadCount) : undefined }
  ];

  useEffect(() => {
    loadViolations();
    loadReports();
    // Load announcements from API and seed notifications for any new ones
    api.get('/announcements').then(res => {
      if (Array.isArray(res.data)) {
        setAnnouncements(res.data);
        // Seed notification centre with announcements not yet stored
        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newNotifs = res.data
            .filter(ann => !existingIds.has(`ann-${ann.id}`))
            .map(ann => ({
              id: `ann-${ann.id}`,
              title: ann.title,
              message: ann.content ? ann.content.slice(0, 100) + (ann.content.length > 100 ? '…' : '') : '',
              type: ann.priority === 'High' ? 'alert' : 'announcement',
              timestamp: ann.created_at || new Date().toISOString(),
              read: false
            }));
          if (newNotifs.length === 0) return prev;
          const next = [...newNotifs, ...prev].slice(0, 50);
          try { localStorage.setItem(`notifications:${residentKey}`, JSON.stringify(next)); } catch {}
          return next;
        });
      }
    }).catch(() => {});
    // Load full profile from API
    api.get('/auth/me').then(res => {
      const d = res.data;
      setProfile({
        name: d.full_name || user?.full_name || '',
        email: d.email || user?.email || '',
        phone: d.contact_no || user?.contact_no || '',
        address: d.address || user?.address || ''
      });
    }).catch(() => {});
    return () => {}; // cleanup handled by socket effect below
  }, [reportStorageKey]);

  // Real-time Socket.IO listener
  useEffect(() => {
    const socket = getSocket();

    const addNotif = (notif) => {
      setNotifications(prev => {
        const next = [{ ...notif, id: notif.id || `rt-${Date.now()}`, read: false, timestamp: new Date().toISOString() }, ...prev].slice(0, 50);
        try { localStorage.setItem(`notifications:${residentKey}`, JSON.stringify(next)); } catch {}
        return next;
      });
    };

    const refreshViolations = () => {
      Promise.all([
        api.get('/violations'),
        api.get('/payments/summary')
      ]).then(([violationsRes, fineSummaryRes]) => {
        if (Array.isArray(violationsRes.data) && fineSummaryRes.data?.items) {
          const fineMap = {};
          fineSummaryRes.data.items.forEach(item => {
            fineMap[item.violation_id] = {
              fine_id: item.fine_id,
              amount: Number(item.balance || 0),
              originalAmount: Number(item.amount || 0),
              paidAmount: Number(item.paid_amount || 0)
            };
          });
          setViolations(violationsRes.data.map(v => {
            const fd = fineMap[v.violation_id] || { fine_id: null, amount: 0, originalAmount: 0, paidAmount: 0 };
            return {
              id: `VIO-${v.violation_id}`,
              type: v.ViolationType?.type_name || 'Unknown Violation',
              fine: v.status === 'Closed/Settled' ? fd.originalAmount : fd.amount,
              paidAmount: fd.paidAmount,
              date: formatDate(v.violation_date),
              status: v.status === 'Awaiting Payment' ? 'unpaid' : v.status === 'Closed/Settled' ? 'paid' : 'pending',
              violationId: v.violation_id,
              fineId: fd.fine_id,
              severity: v.severity
            };
          }));
        }
      }).catch(() => {});
    };

    const refreshReports = () => {
      api.get('/reports').then(res => setReports(Array.isArray(res.data) ? res.data : [])).catch(() => {});
    };

    const handleSystemAlert = (data) => {
      addNotif({
        title: data?.title || 'System Alert',
        message: data?.message || 'You have a new notification.',
        type: data?.type || 'info'
      });
      // Refresh violations if it's about a violation change
      if (data?.incident) refreshViolations();
      // Refresh reports if it's about a report update
      if (data?.title?.includes('Report')) refreshReports();
    };

    const handleNotification = (data) => {
      addNotif({
        id: data?.notification_id ? `notif-${data.notification_id}` : undefined,
        title: data?.title || 'Notification',
        message: data?.message || '',
        type: data?.type || 'info'
      });
      // Auto-refresh relevant data
      if (data?.entity_type === 'violation') refreshViolations();
      if (data?.entity_type === 'report') refreshReports();
    };

    const handleAnnouncement = (data) => {
      setAnnouncements(prev => {
        const exists = prev.some(a => a.id === data.id || a.announcement_id === data.announcement_id);
        return exists ? prev : [data, ...prev];
      });
      addNotif({
        id: `ann-${data.id || data.announcement_id}`,
        title: data?.title || 'New Announcement',
        message: data?.content ? data.content.slice(0, 100) : 'A new announcement was published.',
        type: data?.priority === 'High' ? 'alert' : 'announcement'
      });
    };

    const handleAnnouncementDeleted = ({ id }) => {
      if (!id) return;
      setAnnouncements(prev => prev.filter(a => String(a.announcement_id || a.id) !== String(id)));
    };

    socket.on('system_alert', handleSystemAlert);
    socket.on('notification_received', handleNotification);
    socket.on('announcement_published', handleAnnouncement);
    socket.on('announcement_deleted', handleAnnouncementDeleted);

    return () => {
      socket.off('system_alert', handleSystemAlert);
      socket.off('notification_received', handleNotification);
      socket.off('announcement_published', handleAnnouncement);
      socket.off('announcement_deleted', handleAnnouncementDeleted);
    };
  }, [residentKey]);






  useEffect(() => {
    if (!notifOpen) return;
    const handler = (e) => {
      if (!e.target.closest('[data-notif-root]')) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [notifOpen]);

  const loadViolations = async () => {
    try {
      // Fetch violations AND their fine details
      const [violationsRes, fineSummaryRes] = await Promise.all([
        api.get('/violations'),
        api.get('/payments/summary')
      ]);

      if (Array.isArray(violationsRes.data) && fineSummaryRes.data.items) {
        // Build a map of violation_id -> fine data
        const fineMap = {};
        fineSummaryRes.data.items.forEach(item => {
          fineMap[item.violation_id] = {
            fine_id: item.fine_id,
            amount: Number(item.balance || 0),
            originalAmount: Number(item.amount || 0),
            paidAmount: Number(item.paid_amount || 0)
          };
        });

        // Combine violation and fine data
        const formattedViolations = violationsRes.data.map(v => {
          const fineData = fineMap[v.violation_id] || { fine_id: null, amount: 0, originalAmount: 0, paidAmount: 0 };
          return {
            id: `VIO-${v.violation_id}`,
            type: v.ViolationType?.type_name || 'Unknown Violation',
            fine: v.status === 'Closed/Settled' ? fineData.originalAmount : fineData.amount,
            paidAmount: fineData.paidAmount,
            date: formatDate(v.violation_date),
            status: v.status === 'Awaiting Payment' ? 'unpaid' : v.status === 'Closed/Settled' ? 'paid' : 'pending',
            violationId: v.violation_id,
            fineId: fineData.fine_id,
            severity: v.severity
          };
        });
        setViolations(formattedViolations);
      }
    } catch (error) {
      console.error('Failed to load violations:', error);
      setViolations([]);
    }
  };

  const loadReports = () => {
    api.get('/reports')
      .then(res => setReports(Array.isArray(res.data) ? res.data : []))
      .catch(err => console.error('Failed to load reports:', err));
  };

  const handleSubmitReport = async () => {
    const description = reportForm.description.trim();
    if (!description) {
      showToast('Please add a short description before submitting.', 'error');
      return;
    }

    try {
      const attachment_url = reportPhotos.length > 0 ? reportPhotos[0] : null;
      const res = await api.post('/reports', {
        type: reportForm.type,
        description,
        attachment_url,
        is_blotter: reportForm.isBlotter,
        anonymous: reportForm.anonymous
      });
      
      setReports([res.data.report, ...reports]);
      setReportForm({ type: 'Noise Complaint', description: '', anonymous: false, isBlotter: false });
      setReportPhotos([]);
      showToast(reportForm.isBlotter ? 'Blotter report filed securely with the Captain.' : 'Incident report submitted to Tanod on duty.', 'success');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to submit report. Please try again.', 'error');
    }
  };

  const startBlotterReport = () => {
    setReportForm((form) => ({ ...form, type: 'Community Dispute', isBlotter: true }));
    showToast('Blotter mode enabled. Fill out the details below.', 'info');
  };

  const deactivateBlotterMode = () => {
    setReportForm((form) => ({ ...form, type: 'Noise Complaint', isBlotter: false }));
    showToast('Blotter mode deactivated. You are back to regular incident reporting.', 'info');
  };

  const addNotification = (notif) => {
    setNotifications(prev => {
      // Deduplicate by id
      if (prev.some(n => n.id === notif.id)) return prev;
      const next = [notif, ...prev].slice(0, 50);
      try { localStorage.setItem(`notifications:${residentKey}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const markAllRead = () => {
    setNotifications(prev => {
      const next = prev.map(n => ({ ...n, read: true }));
      try { localStorage.setItem(`notifications:${residentKey}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const setupSocketListener = () => {
    const socket = getSocket();

    const handleAnnouncementPublished = (data) => {
      // Add to announcements list in real-time
      setAnnouncements(prev => {
        if (prev.some(a => String(a.id) === String(data.id))) return prev;
        return [data, ...prev];
      });
      // Add to notification centre
      addNotification({
        id: `ann-${data.id}`,
        title: data.title || 'New Announcement',
        message: data.content ? data.content.slice(0, 100) + (data.content.length > 100 ? '…' : '') : '',
        type: data.priority === 'High' ? 'alert' : 'announcement',
        timestamp: data.created_at || new Date().toISOString(),
        read: false
      });
    };

    const handleSystemAlert = (data) => {
      if (data.title === 'Payment Confirmed' || data.title === 'Violation Recorded') {
        loadViolations();
      }
      if (data.title === 'Report Update') {
        loadReports();
      }
      // Only add to notification centre for non-announcement events (announcements handled above)
      if (data.title !== 'New Announcement') {
        addNotification({
          id: `sys-${Date.now()}`,
          title: data.title || 'System Alert',
          message: data.message || '',
          type: data.type === 'orange' ? 'alert' : 'info',
          timestamp: new Date().toISOString(),
          read: false
        });
      }
      if (data?.message) {
        showToast(data.message, data.type === 'orange' ? 'error' : 'info');
      }
    };

    socket.on('announcement_published', handleAnnouncementPublished);
    socket.on('system_alert', handleSystemAlert);
    return () => {
      socket.off('announcement_published', handleAnnouncementPublished);
      socket.off('system_alert', handleSystemAlert);
    };
  };

  const handlePayment = async () => {
    if (!paymentModal) return;
    setLoading(true);
    try {
      const response = await api.post('/payments', {
        fine_id: paymentModal.fineId,
        amount_paid: paymentModal.amount,
        payment_method: paymentMethod
      });
      showToast(`Payment of ₱${paymentModal.amount} recorded successfully!`, 'success');
      setPaymentModal(null);
      loadViolations(); // Refresh violations list
    } catch (error) {
      showToast('Payment failed: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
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

  const handleNavigation = (view) => {
    setIsSimulatingLoad(true);
    if (view === 'hub') markAllRead();
    setTimeout(() => {
      setActiveView(view);
      setIsSimulatingLoad(false);
    }, 300);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Photo must be smaller than 5MB', 'error');
      return;
    }

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPG, PNG, and WebP formats are allowed', 'error');
      return;
    }

    setPhotoUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const { data } = await api.post('/resident/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfile(p => ({ ...p, photo: data.photo_url }));
      if (typeof updateUser === 'function') {
        updateUser({ token: localStorage.getItem('token'), user: { ...user, photo: data.photo_url } });
      }
      showToast('Photo uploaded successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to upload photo', 'error');
    } finally {
      setPhotoUploadLoading(false);
    }
  };

  const handleReportPhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Limit to 3 photos per report
    if (reportPhotos.length + files.length > 3) {
      showToast('Maximum 3 photos per report', 'error');
      return;
    }

    setPhotoUploadLoading(true);
    try {
      const uploadedPhotos = [];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          showToast('One or more photos exceeded 5MB limit', 'error');
          continue;
        }
        const formData = new FormData();
        formData.append('photo', file);
        const { data } = await api.post('/report/photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadedPhotos.push(data.photo_url);
      }
      setReportPhotos(p => [...p, ...uploadedPhotos]);
      showToast(`${uploadedPhotos.length} photo(s) added to report`, 'success');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to upload report photos', 'error');
    } finally {
      setPhotoUploadLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen md:h-screen bg-[radial-gradient(circle_at_top,_#ffffff_0%,_#f8fafc_45%,_#eef2f7_100%)] text-zinc-900 font-sans selection:bg-blue-100">
      
      <aside className="w-[280px] border-r border-zinc-200/80 bg-white hidden md:flex md:flex-col md:justify-between shadow-[0_24px_60px_-50px_rgba(15,23,42,0.35)]">
        <div className="overflow-y-auto">
          <div className="h-20 flex items-center px-8 border-b border-zinc-100 sticky top-0 bg-white z-10">
            <div className="flex items-center gap-3">
              <div className="bg-zinc-900 p-1.5 rounded-lg shadow-sm">
                <ShieldAlert className="text-white" size={18} />
              </div>
              <span className="font-semibold tracking-tight text-[15px]">FineTrack</span>
            </div>
          </div>

          <div className="px-4 py-6">
            <div className="mx-4 mb-6 rounded-[24px] border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Resident portal</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => handleNavigation('overview')} className="rounded-xl bg-white border border-zinc-200 px-3 py-2 text-left hover:border-blue-300 transition-colors">
                  <LayoutDashboard size={14} className="text-blue-600 mb-1" />
                  <span className="text-[11px] font-bold text-zinc-900">Overview</span>
                </button>
                <button onClick={() => handleNavigation('reports')} className="rounded-xl bg-white border border-zinc-200 px-3 py-2 text-left hover:border-red-300 transition-colors">
                  <Send size={14} className="text-red-600 mb-1" />
                  <span className="text-[11px] font-bold text-zinc-900">Shortcuts</span>
                </button>
              </div>
            </div>
            <p className="px-4 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase mb-3">Service Desk</p>
            <nav className="space-y-0.5">
              <NavItem 
                icon={<LayoutDashboard size={16} />} 
                label="Resident Overview" 
                active={activeView === 'overview'} 
                onClick={() => handleNavigation('overview')} 
              />
              <NavItem 
                icon={<CreditCard size={16} />} 
                label="Ledger & Violations" 
                active={activeView === 'ledger'} 
                onClick={() => handleNavigation('ledger')} 
                badge={unpaidCount ? String(unpaidCount) : undefined}
              />
              <NavItem 
                icon={<Megaphone size={16} />} 
                label="Report an Incident" 
                active={activeView === 'reports'} 
                onClick={() => handleNavigation('reports')} 
              />
            </nav>

            <p className="px-4 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase mb-3 mt-8">Resident Info</p>
            <nav className="space-y-0.5">
              <NavItem 
                icon={<IdCard size={16} />} 
                label="Digital ID Wallet" 
                active={activeView === 'id'} 
                onClick={() => handleNavigation('id')} 
              />
              <NavItem 
                icon={<Radio size={16} />} 
                label="Community Hub" 
                active={activeView === 'hub'} 
                onClick={() => handleNavigation('hub')} 
                badge={unreadCount ? String(unreadCount) : undefined}
              />
            </nav>

            <p className="px-4 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase mb-3 mt-8">Account</p>
            <nav className="space-y-0.5">
              <NavItem 
                icon={<Settings size={16} />} 
                label="Settings & Profile" 
                active={activeView === 'settings'} 
                onClick={() => handleNavigation('settings')} 
              />
            </nav>
          </div>
        </div>

        <div className="p-4 m-4 rounded-xl border border-zinc-200 bg-zinc-50/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
              {initials || 'R'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate text-zinc-900">{displayName}</p>
              <p className="text-xs text-zinc-500 truncate">Resident Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 py-1.5 rounded-md hover:bg-zinc-100 transition-colors"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto relative pb-24 md:pb-0">
        <header className="min-h-16 md:h-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-10 px-4 md:px-8 py-3 md:py-0 flex items-center justify-between">
          <div className="min-w-0 flex items-center gap-3 md:gap-2 text-sm">
            <div className="md:hidden w-9 h-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {initials || 'R'}
            </div>
            <span className="text-zinc-500 hidden sm:inline">Resident</span>
            <ChevronRight size={14} className="text-zinc-300" />
            <span className="font-medium text-zinc-900 capitalize truncate">
              {currentViewTitle}
            </span>
          </div>
          <div className="flex items-center gap-4">
             {/* Notification Bell */}
             <div className="relative" data-notif-root>
               <button
                 onClick={() => setNotifOpen(o => !o)}
                 className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-zinc-200 bg-white text-zinc-500 hover:text-zinc-900 hover:border-zinc-300 transition-colors shadow-sm"
                 aria-label="Notifications"
               >
                 <Bell size={17} />
                 {unreadCount > 0 && (
                   <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full px-1 shadow">
                     {unreadCount > 9 ? '9+' : unreadCount}
                   </span>
                 )}
               </button>

               {/* Notification Dropdown */}
               {notifOpen && (
                 <div className="absolute right-0 top-11 w-80 bg-white border border-zinc-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                   <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
                     <div className="flex items-center gap-2">
                       <Bell size={15} className="text-zinc-500" />
                       <span className="text-sm font-semibold text-zinc-900">Notifications</span>
                       {unreadCount > 0 && (
                         <span className="bg-red-100 text-red-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unreadCount} new</span>
                       )}
                     </div>
                     <div className="flex items-center gap-2">
                       {unreadCount > 0 && (
                         <button onClick={markAllRead} className="text-[11px] font-medium text-blue-600 hover:text-blue-800 transition-colors">
                           Mark all read
                         </button>
                       )}
                       <button onClick={() => setNotifOpen(false)} className="text-zinc-400 hover:text-zinc-700 transition-colors">
                         <X size={15} />
                       </button>
                     </div>
                   </div>
                   <div className="max-h-[360px] overflow-y-auto divide-y divide-zinc-50">
                     {notifications.length === 0 ? (
                       <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                         <div className="w-10 h-10 bg-zinc-100 rounded-xl flex items-center justify-center mb-3">
                           <Bell size={18} className="text-zinc-400" />
                         </div>
                         <p className="text-sm font-semibold text-zinc-700">All caught up</p>
                         <p className="text-xs text-zinc-400 mt-1">Announcements from the Barangay Captain will appear here.</p>
                       </div>
                     ) : notifications.map(n => (
                       <div key={n.id} className={`px-4 py-3 flex gap-3 hover:bg-zinc-50 transition-colors ${!n.read ? 'bg-blue-50/40' : ''}`}>
                         <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${!n.read ? (n.type === 'alert' ? 'bg-red-500' : n.type === 'announcement' ? 'bg-blue-500' : 'bg-amber-500') : 'bg-transparent'}`} />
                         <div className="min-w-0 flex-1">
                           <p className="text-sm font-semibold text-zinc-900 leading-tight">{n.title}</p>
                           {n.message && <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed line-clamp-2">{n.message}</p>}
                           <p className="text-[10px] text-zinc-400 mt-1">
                             {new Date(n.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                           </p>
                         </div>
                       </div>
                     ))}
                   </div>
                   {notifications.length > 0 && (
                     <div className="border-t border-zinc-100 px-4 py-2.5">
                       <button
                         onClick={() => { handleNavigation('hub'); setNotifOpen(false); }}
                         className="w-full text-xs font-medium text-zinc-500 hover:text-zinc-900 text-center py-1 rounded-lg hover:bg-zinc-50 transition-colors"
                       >
                         View Community Hub →
                       </button>
                     </div>
                   )}
                 </div>
               )}
             </div>

             <button onClick={() => handleNavigation('settings')} className="md:hidden text-zinc-500 hover:text-zinc-900 p-2 rounded-xl border border-zinc-200 bg-white"><Settings size={17}/></button>
          </div>
        </header>

        <div className={`px-4 py-5 sm:p-6 md:p-8 max-w-5xl mx-auto transition-opacity duration-300 ${isSimulatingLoad ? 'opacity-40' : 'opacity-100'}`}>
          
          {/* VIEW: RESIDENT OVERVIEW */}
          {activeView === 'overview' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
              <header>
                <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-zinc-900 mb-1">Resident Overview</h1>
                <p className="text-sm text-zinc-500">Welcome back, {displayName}. Here are your current barangay services.</p>
              </header>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <OverviewCard icon={<CreditCard size={20} />} label="Outstanding" value={`₱${money(outstandingTotal)}`} tone="red" />
                <OverviewCard icon={<FileSearch size={20} />} label="My Reports" value={String(reports.length)} tone="blue" />
                <OverviewCard icon={<IdCard size={20} />} label="Resident ID" value={`#${residentId}`} tone="zinc" />
              </div>
              <section className="bg-white border border-zinc-200 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-5">
                  <h2 className="font-semibold text-zinc-900">Shortcuts</h2>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Quick actions</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <ShortcutButton icon={<CreditCard size={18} />} label="Pay Fines" onClick={() => handleNavigation('ledger')} />
                  <ShortcutButton icon={<ShieldAlert size={18} />} label="File Blotter" onClick={() => { handleNavigation('reports'); startBlotterReport(); }} />
                  <ShortcutButton icon={<IdCard size={18} />} label="Show Digital ID" onClick={() => handleNavigation('id')} />
                  <ShortcutButton icon={<PhoneCall size={18} />} label="Emergency Lines" onClick={() => handleNavigation('hub')} />
                </div>
              </section>
            </div>
          )}

          {/* VIEW: DOCUMENT REQUESTS */}
          {/* VIEW: LEDGER & VIOLATIONS */}
          {activeView === 'ledger' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
              <header>
                <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-zinc-900 mb-1">Ledger & Penalties</h1>
                <p className="text-sm text-zinc-500">Review outstanding fines and your payment history.</p>
              </header>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 bg-white border border-red-200 rounded-2xl shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><AlertCircle size={64} className="text-red-500"/></div>
                  <p className="text-xs font-medium text-red-600 uppercase tracking-widest mb-1">Total Outstanding</p>
                  <p className="text-3xl font-semibold text-zinc-900">₱{money(outstandingTotal)}</p>
                </div>
                <div className="p-5 bg-white border border-zinc-200 rounded-2xl shadow-sm">
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-1">Total Settled</p>
                  <p className="text-3xl font-semibold text-zinc-900">₱{money(settledTotal)}</p>
                </div>
                <div className="p-5 bg-zinc-900 text-white rounded-2xl shadow-sm flex flex-col justify-center items-start">
                  <p className="text-sm font-medium mb-3">Settle your dues quickly.</p>
                  <button
                    disabled={outstandingTotal === 0}
                    onClick={() => {
                      const firstUnpaid = violations.find((item) => item.status === 'unpaid' && item.fineId);
                      if (firstUnpaid) setPaymentModal({ fineId: firstUnpaid.fineId, violationId: firstUnpaid.violationId, amount: firstUnpaid.fine, type: firstUnpaid.type });
                    }}
                    className="text-sm bg-white text-zinc-900 px-4 py-2 rounded-lg font-medium hover:bg-zinc-100 transition-colors w-full disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {outstandingTotal > 0 ? 'Pay Outstanding Balance' : 'No Outstanding Balance'}
                  </button>
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-4 md:px-6 py-4 border-b border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                  <h3 className="font-semibold text-zinc-900">Violation History</h3>
                  <div className="relative w-full sm:w-auto">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={14}/>
                    <input type="text" placeholder="Search records..." className="w-full sm:w-auto pl-9 pr-4 py-2 sm:py-1.5 text-sm border border-zinc-200 rounded-lg outline-none bg-white" />
                  </div>
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-100">
                        <th className="px-6 py-3 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Incident Date</th>
                        <th className="px-6 py-3 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Violation Details</th>
                        <th className="px-6 py-3 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider text-right">Penalty</th>
                        <th className="px-6 py-3 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Status & Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {violations.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="px-6 py-12">
                            <EmptyState icon={<CheckCircle2 size={24} />} title="No violations or fines found" desc="Your ledger will stay at zero until a valid violation or paid fine is recorded under your account." />
                          </td>
                        </tr>
                      ) : violations.map(v => (
                        <tr key={v.id} className="hover:bg-zinc-50/50 transition-colors group">
                          <td className="px-6 py-4 text-sm text-zinc-500">{v.date}</td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-zinc-900">{v.type}</p>
                            <p className="text-xs text-zinc-400 font-mono mt-0.5">{v.id}</p>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-zinc-900 text-right">₱{money(v.fine)}</td>
                          <td className="px-6 py-4">
                            {v.status === 'unpaid' ? (
                              <div className="flex items-center gap-3">
                                <span className="px-2 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10">Unpaid</span>
                                {v.fineId && <button onClick={() => setPaymentModal({ fineId: v.fineId, violationId: v.violationId, amount: v.fine, type: v.type })} className="text-xs font-medium text-blue-600 hover:text-blue-800 underline decoration-blue-300 underline-offset-2">Pay Now</button>}
                              </div>
                            ) : v.status === 'paid' ? (
                              <div>
                                <span className="px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/10 mb-1">Settled</span>
                                <p className="text-[11px] text-zinc-500 flex items-center gap-1">via GCash • {v.date}</p>
                              </div>
                            ) : (
                              <span className="px-2 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10">Pending Review</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="md:hidden divide-y divide-zinc-100">
                  {violations.length === 0 ? (
                    <div className="p-4">
                      <EmptyState icon={<CheckCircle2 size={24} />} title="No violations or fines found" desc="Your ledger will stay at zero until a valid violation or paid fine is recorded under your account." />
                    </div>
                  ) : violations.map((v) => (
                    <div key={v.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900">{v.type}</p>
                          <p className="text-xs text-zinc-400 font-mono mt-1">{v.id} • {v.date}</p>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900 shrink-0">₱{money(v.fine)}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        {v.status === 'unpaid' ? (
                          <span className="px-2 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10">Unpaid</span>
                        ) : v.status === 'paid' ? (
                          <span className="px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/10">Settled</span>
                        ) : (
                          <span className="px-2 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10">Pending Review</span>
                        )}
                        {v.status === 'unpaid' && v.fineId && (
                          <button onClick={() => setPaymentModal({ fineId: v.fineId, violationId: v.violationId, amount: v.fine, type: v.type })} className="text-xs font-medium text-blue-600 hover:text-blue-800 underline decoration-blue-300 underline-offset-2">Pay Now</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* NEW VIEW: REPORT AN INCIDENT */}
          {activeView === 'reports' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
               <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
                <div>
                  <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-zinc-900 mb-1">Report an Incident</h1>
                  <p className="text-sm text-zinc-500">Submit community concerns or report violations safely.</p>
                </div>
                <button onClick={startBlotterReport} className="w-full sm:w-auto justify-center bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-700 transition-colors shadow-sm flex items-center gap-2">
                   <ShieldAlert size={16}/> File a Blotter Report
                </button>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white p-4 md:p-6 rounded-2xl border border-zinc-200">
                    <h3 className="font-semibold text-sm text-zinc-900 mb-4 uppercase tracking-widest text-[11px]">{reportForm.isBlotter ? 'Blotter Report Form' : 'Quick Report Form'}</h3>
                    <div className="space-y-4">
                      {reportForm.isBlotter && (
                        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <span>Blotter mode is active. This report will be saved as an official blotter entry under your resident account.</span>
                          <button
                            type="button"
                            onClick={deactivateBlotterMode}
                            className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                          >
                            Deactivate
                          </button>
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-500 uppercase mb-1.5">Incident Type</label>
                        <select
                          value={reportForm.type}
                          onChange={(event) => setReportForm((form) => ({ ...form, type: event.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm bg-zinc-50/30"
                        >
                          <option>Noise Complaint</option>
                          <option>Sanitation Issue</option>
                          <option>Security Threat</option>
                          <option>Infrastructure Damage</option>
                          <option>Community Dispute</option>
                          <option>Lost Item / Document</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-500 uppercase mb-1.5">Description</label>
                        <textarea
                          value={reportForm.description}
                          onChange={(event) => setReportForm((form) => ({ ...form, description: event.target.value }))}
                          placeholder="Tell us what's happening..."
                          className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm h-32 outline-none focus:border-zinc-400"
                        ></textarea>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-2">
                         <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                            <label className="flex items-center gap-2 text-xs font-medium text-zinc-500 bg-zinc-100 px-3 py-2 rounded-lg hover:bg-zinc-200 cursor-pointer">
                              <input
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleReportPhotoUpload}
                                disabled={photoUploadLoading}
                                className="hidden"
                              />
                              <Camera size={14}/> {photoUploadLoading ? 'Uploading...' : 'Add Photo'}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                id="anon"
                                checked={reportForm.anonymous}
                                onChange={(event) => setReportForm((form) => ({ ...form, anonymous: event.target.checked }))}
                                className="rounded border-zinc-300"
                              />
                              <label htmlFor="anon" className="text-xs text-zinc-500 flex items-center gap-1"><EyeOff size={12}/> Report anonymously</label>
                            </div>
                         </div>
                         <button onClick={handleSubmitReport} className="w-full sm:w-auto bg-zinc-900 text-white px-6 py-2.5 sm:py-2 rounded-lg text-sm font-medium">Submit Report</button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-widest">My Recent Reports</h3>
                  {reports.length === 0 ? (
                    <EmptyState icon={<FileSearch size={24} />} title="No reports under your account" desc="Reports from mock data or other resident accounts will not appear here." />
                  ) : reports.map(rpt => (
                    <div key={rpt.report_id || rpt.id} className="p-4 bg-white border border-zinc-200 rounded-xl hover:border-zinc-300 transition-all">
                       <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest mr-2 ${rpt.is_blotter ? 'bg-red-50 text-red-600' : 'bg-zinc-100 text-zinc-500'}`}>{rpt.is_blotter ? 'Blotter' : 'Report'}</span>
                            <span className="text-sm font-medium text-zinc-900">{rpt.type}</span>
                          </div>
                          <StatusBadge status={normalizeStatus(rpt.status || 'Pending')} />
                       </div>
                       <p className="text-xs text-zinc-600 mb-2 truncate">{rpt.description}</p>
                       <p className="text-[10px] text-zinc-400 font-mono">#{rpt.report_id || rpt.id} • {rpt.created_at ? formatDate(rpt.created_at) : rpt.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* NEW VIEW: FACILITY BOOKING */}
          {/* NEW VIEW: DIGITAL ID WALLET */}
          {activeView === 'id' && (
             <div className="space-y-8 md:space-y-12 flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in zoom-in-95">
                <div className="relative group w-full max-w-[380px] aspect-[19/12]">
                   {/* Front Side */}
                   <div className="absolute inset-0 bg-zinc-900 rounded-[20px] md:rounded-[24px] p-4 sm:p-6 text-white shadow-2xl overflow-hidden ring-1 ring-white/20">
                      {/* Subtle pattern background */}
                      <div className="absolute inset-0 opacity-10 pointer-events-none">
                         <div className="absolute top-0 right-0 w-64 h-64 bg-white/20 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                         <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 rounded-full -ml-20 -mb-20 blur-3xl"></div>
                      </div>
                      
                      <div className="relative z-10 h-full flex flex-col justify-between">
                         <div className="flex justify-between items-start">
                            <div>
                               <p className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Barangay Resident Card</p>
                               <h2 className="text-lg sm:text-xl font-bold tracking-tight mt-1">Cuenca, Batangas</h2>
                            </div>
                            <ShieldAlert className="text-blue-400" size={24}/>
                         </div>

                         <div className="flex gap-4 items-end">
                            <div className="w-14 h-16 sm:w-16 sm:h-20 bg-white/10 rounded-lg backdrop-blur-sm border border-white/10 flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0">{initials || 'R'}</div>
                            <div className="min-w-0">
                               <p className="text-base sm:text-lg font-bold leading-none mb-1 truncate">{displayName}</p>
                               <p className="text-xs text-white/50 font-mono tracking-wider">Resident ID #{residentId}</p>
                               <p className="text-[11px] text-white/70 mt-2 max-w-[220px] truncate">{profile.address || user?.address || 'No registered address on file'}</p>
                               <div className="flex gap-3 sm:gap-4 mt-3">
                                  <div><p className="text-[9px] text-white/40 uppercase">Contact</p><p className="text-[10px] font-bold">{profile.phone || user?.contact_no || 'N/A'}</p></div>
                                  <div><p className="text-[9px] text-white/40 uppercase">Status</p><p className="text-[10px] font-bold">{outstandingTotal > 0 ? 'With Balance' : 'Clear'}</p></div>
                               </div>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="max-w-xs text-center space-y-4">
                    <div className="bg-white p-4 rounded-2xl border border-zinc-200 inline-block shadow-sm">
                       <div className="w-32 h-32 bg-zinc-50 border-2 border-zinc-100 rounded-xl flex flex-col items-center justify-center gap-1">
                          <div className="w-24 h-24 bg-zinc-900 rounded-lg p-2 flex items-center justify-center">
                             <div className="grid grid-cols-4 gap-1 w-full h-full">
                                {[...Array(16)].map((_, i) => <div key={i} className={`rounded-[1px] ${Math.random() > 0.5 ? 'bg-white' : 'bg-transparent'}`}></div>)}
                             </div>
                          </div>
                       </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-zinc-900">Verified Identity Card</h3>
                      <p className="text-sm text-zinc-500 px-4">Show this QR code at the Barangay Hall for fast processing of any request.</p>
                    </div>
                    <button className="text-blue-600 font-medium text-sm flex items-center gap-2 mx-auto hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors">
                      <IdCard size={16}/> Add to Apple Wallet
                    </button>
                </div>
             </div>
          )}

          {/* VIEW: COMMUNITY HUB */}
          {activeView === 'hub' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
              <header>
                <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-zinc-900 mb-1">Community Hub</h1>
                <p className="text-sm text-zinc-500">Stay updated with local events and critical emergency lines.</p>
              </header>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
                  <div className="flex items-center gap-2 text-emerald-700 mb-2"><Sparkles size={18}/><span className="text-xs font-bold uppercase tracking-widest">Today</span></div>
                  <p className="text-sm font-semibold text-emerald-950">{hubItems[0]?.title || 'Barangay services are open today'}</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5">
                  <div className="flex items-center gap-2 text-amber-700 mb-2"><Calendar size={18}/><span className="text-xs font-bold uppercase tracking-widest">Upcoming</span></div>
                  <p className="text-sm font-semibold text-amber-950">{hubItems[1]?.title || 'Watch for new community events'}</p>
                </div>
                <button onClick={() => handleNavigation('reports')} className="bg-white border border-zinc-200 rounded-2xl p-5 text-left hover:border-blue-300 transition-colors">
                  <div className="flex items-center gap-2 text-blue-700 mb-2"><Megaphone size={18}/><span className="text-xs font-bold uppercase tracking-widest">Participate</span></div>
                  <p className="text-sm font-semibold text-zinc-900">Send a concern or report a local issue.</p>
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  <h3 className="text-sm font-semibold text-zinc-900">Bulletin Board</h3>
                  {hubItems.length === 0 ? (
                    <div className="p-6 bg-white border border-dashed border-zinc-300 rounded-2xl text-center">
                      <p className="text-sm font-semibold text-zinc-700">No announcements yet.</p>
                      <p className="text-xs text-zinc-500 mt-1">New posts from Captain and Tanod will appear here.</p>
                    </div>
                  ) : hubItems.map((ann, idx) => (
                    <div key={ann.id || ann.announcement_id || idx} className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm hover:border-zinc-300 transition-colors">
                      <div className="flex items-center gap-3 mb-3">
                        <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full ${ann.category === 'Event' ? 'bg-purple-100 text-purple-700' : (ann.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}`}>{ann.category || ann.priority || 'Notice'}</span>
                        <span className="text-xs text-zinc-400 font-medium">{ann.date || formatDate(ann.created_at)}</span>
                      </div>
                      <h4 className="text-lg font-medium text-zinc-900 mb-2">{ann.title}</h4>
                      <p className="text-sm text-zinc-600 leading-relaxed">{ann.content}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-zinc-900">Emergency Lines</h3>
                  <div className="group p-5 bg-white border border-zinc-200 rounded-2xl shadow-sm hover:border-blue-300 hover:shadow-md transition-all cursor-pointer">
                    <div className="flex items-center gap-3 mb-3"><div className="bg-blue-50 p-2 rounded-lg text-blue-600"><Building size={20}/></div><h4 className="font-medium text-zinc-900">Barangay Hall</h4></div>
                    <p className="text-2xl font-semibold tracking-tight text-zinc-900 group-hover:text-blue-600 transition-colors">043 756 1234</p>
                    <p className="text-xs text-zinc-500 mt-1">Available 24/7 for general inquiries.</p>
                  </div>
                  <div className="group p-5 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer">
                    <div className="flex items-center gap-3 mb-3"><div className="bg-zinc-800 p-2 rounded-lg text-white"><Smartphone size={20}/></div><h4 className="font-medium text-zinc-300">Tanod Patrol</h4></div>
                    <p className="text-2xl font-semibold tracking-tight text-white">0917 000 2000</p>
                    <p className="text-xs text-zinc-400 mt-1">Direct line for immediate response.</p>
                  </div>
                  <div className="group p-5 bg-red-50 border border-red-100 rounded-2xl shadow-sm hover:border-red-300 transition-all cursor-pointer">
                     <h4 className="font-medium text-red-900 mb-1">National Emergency</h4>
                     <p className="text-2xl font-semibold tracking-tight text-red-700">911</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: SETTINGS */}
          {activeView === 'settings' && (
            <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-2">
               <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-zinc-900 mb-6 md:mb-8">Settings & Profile</h1>
               <div className="space-y-8">
                 <section className="bg-white p-4 md:p-8 rounded-2xl border border-zinc-200 shadow-sm">
                   <h2 className="text-lg font-medium text-zinc-900 mb-6">Personal Information</h2>
                   {profileNotice && (
                     <div className={`mb-4 p-3 rounded-lg text-sm font-medium ${profileNotice.includes('success') || profileNotice.includes('updated') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>{profileNotice}</div>
                   )}
                   <div className="space-y-5">
                      <Input label="Full Name" value={profile.name} disabled />
                      <Input label="Email Address" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
                      <Input label="Phone Number" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
                      <Input label="Registered Address" value={profile.address} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} />
                   </div>
                   <div className="mt-8 pt-6 border-t border-zinc-100 flex justify-end">
                     <button
                       disabled={profileSaving}
                       onClick={async () => {
                         setProfileSaving(true);
                         setProfileNotice('');
                         try {
                           const { data } = await api.patch('/auth/me', { contact_no: profile.phone, address: profile.address, full_name: profile.name });
                           if (typeof updateUser === 'function' && data.user) {
                             updateUser({ token: localStorage.getItem('token'), user: data.user });
                           }
                           setProfileNotice('Profile updated successfully.');
                         } catch (err) {
                           setProfileNotice(err.response?.data?.error || 'Failed to save changes.');
                         } finally {
                           setProfileSaving(false);
                         }
                       }}
                       className="bg-zinc-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                     >
                       {profileSaving ? 'Saving...' : 'Save Changes'}
                     </button>
                   </div>
                 </section>
                 <section className="bg-white p-4 md:p-8 rounded-2xl border border-zinc-200 shadow-sm">
                   <h2 className="text-lg font-medium text-zinc-900 mb-2">Notification Preferences</h2>
                   <p className="text-sm text-zinc-500 mb-6">Choose what updates you want to receive directly.</p>
                   <div className="space-y-4">
                     <Toggle label="Document Status Updates" desc="Get notified when your request is ready for pickup." defaultChecked />
                     <Toggle label="Violation Alerts" desc="Immediate alerts if a fine is issued to your name." defaultChecked />
                     <Toggle label="Community Announcements" desc="Weekly digests of barangay events and notices." />
                   </div>
                 </section>
               </div>
            </div>
          )}

        </div>
      </main>

      {/* NEW REQUEST MODAL */}

      {/* PAYMENT MODAL */}
      {paymentModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-zinc-200 flex justify-between items-center">
              <h3 className="font-semibold text-zinc-900">Pay Fine</h3>
              <button onClick={() => setPaymentModal(null)} className="text-zinc-400 hover:text-zinc-900">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <p className="text-sm text-zinc-500 mb-1">Violation Type</p>
                <p className="text-lg font-semibold text-zinc-900">{paymentModal.type}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-500 mb-1">Amount Due</p>
                <p className="text-3xl font-bold text-zinc-900">₱{paymentModal.amount}.00</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                >
                  <option value="gcash">GCash</option>
                  <option value="maya">Maya</option>
                  <option value="bdo">BDO Online</option>
                  <option value="cash">Cash (Barangay Hall)</option>
                </select>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs font-medium text-blue-900">ℹ️ Payment confirmation will be sent via SMS upon completion.</p>
              </div>
              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setPaymentModal(null)} 
                  className="flex-1 px-4 py-2.5 border border-zinc-200 text-zinc-900 font-medium rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handlePayment} 
                  disabled={loading}
                  className="flex-1 px-4 py-2.5 bg-zinc-900 text-white font-medium rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`fixed bottom-24 md:bottom-5 left-4 right-4 md:left-auto md:right-5 px-4 py-3 rounded-lg font-medium shadow-lg animate-in fade-in slide-in-from-bottom-2 ${
          toast.type === 'success' ? 'bg-green-600 text-white' : toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-blue-600 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-xl px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-20px_45px_-35px_rgba(15,23,42,0.7)]">
        <div className="grid grid-cols-5 gap-1">
          {mobileNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigation(item.id)}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-semibold transition-colors ${activeView === item.id ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <span className="absolute right-3 top-2 min-w-4 rounded-full bg-red-600 px-1 text-[9px] leading-4 text-white">{item.badge}</span>}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// --- HIGH-END UI COMPONENTS ---

const NavItem = ({ icon, label, active, onClick, badge }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
      active 
        ? 'bg-zinc-100/80 text-zinc-900' 
        : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
    }`}
  >
    <div className="flex items-center gap-3">
      <span className={active ? 'text-zinc-900' : 'text-zinc-400'}>{icon}</span>
      {label}
    </div>
    {badge && <span className="bg-zinc-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md min-w-[20px] text-center">{badge}</span>}
  </button>
);

const OverviewCard = ({ icon, label, value, tone = 'zinc' }) => {
  const tones = {
    red: 'bg-red-50 text-red-700 border-red-100',
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    zinc: 'bg-zinc-50 text-zinc-700 border-zinc-200'
  };
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm">
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${tones[tone] || tones.zinc}`}>{icon}</div>
      <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-2xl font-semibold text-zinc-900 truncate">{value}</p>
    </div>
  );
};

const ShortcutButton = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-left text-sm font-semibold text-zinc-800 hover:bg-white hover:border-zinc-300 transition-colors"
  >
    <span className="text-zinc-500">{icon}</span>
    {label}
  </button>
);

const StatusBadge = ({ status }) => {
  const styles = {
    submitted: 'bg-sky-50 text-sky-700 border-sky-200/50',
    pending: 'bg-amber-50 text-amber-700 border-amber-200/50',
    processing: 'bg-blue-50 text-blue-700 border-blue-200/50',
    completed: 'bg-green-50 text-green-700 border-green-200/50',
    history: 'bg-green-50 text-green-700 border-green-200/50',
    rejected: 'bg-red-50 text-red-700 border-red-200/50',
    investigating: 'bg-purple-50 text-purple-700 border-purple-200/50',
    resolved: 'bg-green-50 text-green-700 border-green-200/50'
  };
  return <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${styles[status] || styles.pending}`}>{status}</span>;
};

const StepItem = ({ label, date, active, completed }) => (
  <div className="flex flex-col items-center w-1/3 z-10">
    <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 bg-white transition-colors duration-500 ${completed ? 'border-blue-600 text-blue-600' : active ? 'border-blue-600' : 'border-zinc-200'}`}>
      {completed ? <CheckCircle2 size={14} /> : <div className={`w-2 h-2 rounded-full ${active ? 'bg-blue-600' : 'bg-transparent'}`}></div>}
    </div>
    <p className={`text-xs font-semibold mt-3 mb-0.5 ${active ? 'text-zinc-900' : 'text-zinc-400'}`}>{label}</p>
    <p className="text-[10px] text-zinc-500 text-center px-2">{date}</p>
  </div>
);

const EmptyState = ({ icon, title, desc }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center border border-dashed border-zinc-200 rounded-2xl bg-zinc-50/50">
    <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-100 text-zinc-400 mb-4">{icon}</div>
    <h3 className="text-sm font-semibold text-zinc-900 mb-1">{title}</h3>
    <p className="text-sm text-zinc-500 max-w-sm">{desc}</p>
  </div>
);

const FacilityCard = ({ title, price, img, capacity, features }) => (
  <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm hover:border-zinc-400 transition-all flex flex-col">
     <div className="h-32 bg-zinc-50 flex items-center justify-center text-4xl">{img}</div>
     <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-1">
           <h4 className="font-semibold text-zinc-900">{title}</h4>
           <span className="text-xs font-bold text-blue-600">{price}</span>
        </div>
        <p className="text-xs text-zinc-500 mb-4 flex items-center gap-1"><IdCard size={10}/> Cap: {capacity}</p>
        <div className="flex flex-wrap gap-1.5 mt-auto">
           {features.map(f => <span key={f} className="text-[9px] font-bold text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-full uppercase">{f}</span>)}
        </div>
     </div>
  </div>
);

const Input = ({ label, value, onChange, type = "text", disabled = false }) => (
  <div>
    <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-widest mb-1.5">{label}</label>
    <input type={type} value={value || ''} onChange={onChange} disabled={disabled} className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none ${disabled ? 'bg-zinc-50 border-zinc-200 text-zinc-500 cursor-not-allowed' : 'bg-white border-zinc-200 text-zinc-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'}`} />
  </div>
);

const Toggle = ({ label, desc, defaultChecked }) => {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <div className="flex items-start justify-between p-4 border border-zinc-100 rounded-xl hover:bg-zinc-50/50 transition-colors cursor-pointer" onClick={() => setChecked(!checked)}>
      <div><p className="text-sm font-medium text-zinc-900">{label}</p><p className="text-xs text-zinc-500 mt-0.5">{desc}</p></div>
      <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${checked ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
        <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
      </div>
    </div>
  );
};