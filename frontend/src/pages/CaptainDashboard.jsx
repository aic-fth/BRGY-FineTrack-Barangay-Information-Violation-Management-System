import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileCheck,
  Grid,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Plus,
  Radio,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  User,
  Users,
  UserCheck,
  Wallet,
  Zap,
  X,
  Save,
  Phone,
  Mail,
  Home,
  BadgeCheck,
  Clock,
  ChevronDown,
  XCircle,
  FileText,
  ClipboardList,
  UserCog
} from 'lucide-react';
import api from '../utils/api';
import { getSocket } from '../utils/socket';
import ResidentDetailModal from '../components/ResidentDetailModal';

const TABS = ['Overview', 'Violations', 'Blotter Desk', 'Alerts', 'Fines', 'Residents', 'Profile', 'Reports'];

const FALLBACK_KPIS = [
  { id: 1, label: 'Total Earnings', value: '₱0', trend: 'Live', color: 'emerald' },
  { id: 2, label: 'Pending Violations', value: '0', trend: 'Queue', color: 'rose' },
  { id: 3, label: 'Total Residents', value: '0', trend: 'Records', color: 'blue' },
  { id: 4, label: 'Active Alerts', value: '0', trend: 'Live', color: 'amber' }
];

const FALLBACK_REVENUE = [
  { month: 'Jan', vio: 40, rev: 30 },
  { month: 'Feb', vio: 55, rev: 45 },
  { month: 'Mar', vio: 30, rev: 50 },
  { month: 'Apr', vio: 70, rev: 40 }
];

const DEFAULT_ANNOUNCEMENT = { title: '', content: '', priority: 'Normal' };

export default function CaptainDashboard({ user, updateUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [kpis, setKpis] = useState([]);
  const [violations, setViolations] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [paymentsFeed, setPaymentsFeed] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [blotters, setBlotters] = useState([]);
  const [announcementDraft, setAnnouncementDraft] = useState(DEFAULT_ANNOUNCEMENT);
  const [showAnnouncementComposer, setShowAnnouncementComposer] = useState(false);
  const [showResidentLookup, setShowResidentLookup] = useState(false);
  const refreshTimerRef = useRef(null);

  // Notification state
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // Profile state
  const [profileForm, setProfileForm] = useState({ full_name: '', contact_no: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  // Residents Registry state
  const [registryResidents, setRegistryResidents] = useState([]);
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryLoading, setRegistryLoading] = useState(false);
  const [registryStats, setRegistryStats] = useState({ total: 0, verified: 0, unverified: 0, withOutstandingFines: 0 });
  const [selectedResident, setSelectedResident] = useState(null);
  const [residentDetail, setResidentDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [selectedResidentId, setSelectedResidentId] = useState(null);

  const theme = darkMode ? 'bg-[#0B1121] text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardGlass = darkMode
    ? 'bg-white/5 backdrop-blur-2xl border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
    : 'bg-white/80 backdrop-blur-2xl border-slate-200 shadow-xl shadow-slate-200/50';

  const pendingViolations = useMemo(() => violations.filter((item) => item.status === 'Pending Approval'), [violations]);
  const awaitingPayment = useMemo(() => violations.filter((item) => item.status === 'Awaiting Payment'), [violations]);
  const settled = useMemo(() => violations.filter((item) => item.status === 'Closed/Settled'), [violations]);
  const kpiSnapshot = useMemo(() => {
    if (!kpis.length) {
      return {
        totalEarnings: 0,
        pendingViolations: pendingViolations.length,
        awaitingPaymentViolations: awaitingPayment.length,
        resolvedViolations: settled.length,
        totalResidents: 0
      };
    }

    const findValue = (label, fallback = 0) => {
      const match = kpis.find((kpi) => kpi.rawLabel === label);
      if (!match) return fallback;
      return Number(match.rawValue || 0);
    };

    return {
      totalEarnings: findValue('Total Earnings', 0),
      pendingViolations: findValue('Pending Violations', pendingViolations.length),
      awaitingPaymentViolations: findValue('Awaiting Payment Violations', awaitingPayment.length),
      resolvedViolations: findValue('Resolved Violations', settled.length),
      totalResidents: findValue('Total Residents', 0)
    };
  }, [kpis, pendingViolations.length, awaitingPayment.length, settled.length]);

  const filteredViolations = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return violations;
    return violations.filter((item) => matchesTerm(item, term, ['violation_id', 'status', 'zone', 'address'], ['Resident', 'ViolationType']));
  }, [violations, query]);


  useEffect(() => {
    const savedTheme = localStorage.getItem('captain-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setDarkMode(savedTheme === 'dark');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const socket = getSocket();

    const clearRefreshTimer = () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };

    const fetchHeavyData = async () => {
      try {
        setLoading(true);
        setErrorBanner('');
        const [violationsRes, announcementsRes, kpiRes, blottersRes, notificationsRes] = await Promise.all([
          api.get('/violations').catch(() => ({ data: [] })),
          api.get('/announcements').catch(() => ({ data: [] })),
          api.get('/dashboard/kpi').catch(() => ({ data: null })),
          api.get('/reports').catch(() => ({ data: [] })),
          api.get('/notifications').catch(() => ({ data: [] }))
        ]);

        if (!mounted) return;

        setViolations(Array.isArray(violationsRes.data) ? violationsRes.data : []);
        setAnnouncements(Array.isArray(announcementsRes.data) ? announcementsRes.data : []);
        setBlotters(Array.isArray(blottersRes.data) ? blottersRes.data : []);

        const fetchedNotifs = Array.isArray(notificationsRes.data) ? notificationsRes.data : [];
        setNotifications(fetchedNotifs);
        setUnreadCount(fetchedNotifs.filter(n => !n.is_read).length);

        if (kpiRes.data && typeof kpiRes.data === 'object') {
          const kpi = kpiRes.data;
          setKpis([
            { id: 1, label: 'Total Earnings', rawLabel: 'Total Earnings', rawValue: Number(kpi.totalEarnings || 0), value: `₱${Number(kpi.totalEarnings || 0).toLocaleString()}`, trend: 'Live', color: 'emerald' },
            { id: 2, label: 'Pending Violations', rawLabel: 'Pending Violations', rawValue: Number(kpi.pendingViolations || 0), value: String(kpi.pendingViolations || 0), trend: 'Queue', color: 'rose' },
            { id: 3, label: 'Total Residents', rawLabel: 'Total Residents', rawValue: Number(kpi.totalResidents || 0), value: String(kpi.totalResidents || 0), trend: 'Records', color: 'blue' },
            { id: 4, label: 'Active Alerts', rawLabel: 'Active Alerts', rawValue: Number((announcementsRes.data || []).length), value: String((announcementsRes.data || []).length), trend: 'Live', color: 'amber' }
          ]);
        } else {
          setKpis(FALLBACK_KPIS);
        }
      } catch (error) {
        console.error('CaptainDashboard refresh failed', error);
        setErrorBanner('Some live data could not be loaded. Showing available records.');
        setKpis(FALLBACK_KPIS);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const refreshHeavyData = async () => {
      try {
        const [paymentsRes, leaderboardRes] = await Promise.all([
          api.get('/payments/live?limit=12').catch(() => ({ data: [] })),
          api.get('/dashboard/leaderboard').catch(() => ({ data: [] }))
        ]);

        if (!mounted) return;

        setPaymentsFeed(Array.isArray(paymentsRes.data) ? paymentsRes.data : []);
        setLeaderboard(Array.isArray(leaderboardRes.data) ? leaderboardRes.data : []);
      } catch (error) {
        console.error('CaptainDashboard secondary refresh failed', error);
      }
    };

    const refreshKpiOnly = async () => {
      try {
        const kpiRes = await api.get('/dashboard/kpi').catch(() => ({ data: null }));
        if (!mounted) return;
        if (kpiRes.data && typeof kpiRes.data === 'object') {
          const kpi = kpiRes.data;
          setKpis([
            { id: 1, label: 'Total Earnings', rawLabel: 'Total Earnings', rawValue: Number(kpi.totalEarnings || 0), value: `₱${Number(kpi.totalEarnings || 0).toLocaleString()}`, trend: 'Live', color: 'emerald' },
            { id: 2, label: 'Pending Violations', rawLabel: 'Pending Violations', rawValue: Number(kpi.pendingViolations || 0), value: String(kpi.pendingViolations || 0), trend: 'Queue', color: 'rose' },
            { id: 3, label: 'Total Residents', rawLabel: 'Total Residents', rawValue: Number(kpi.totalResidents || 0), value: String(kpi.totalResidents || 0), trend: 'Records', color: 'blue' },
            { id: 4, label: 'Active Alerts', rawLabel: 'Active Alerts', rawValue: Number(announcements.length), value: String(announcements.length), trend: 'Live', color: 'amber' }
          ]);
        }
      } catch (error) {
        console.error('CaptainDashboard KPI refresh failed', error);
      }
    };

    const scheduleCoreRefresh = () => {
      clearRefreshTimer();
      refreshTimerRef.current = window.setTimeout(() => {
        fetchHeavyData();
      }, 250);
    };

    const onCoreEvent = () => {
      scheduleCoreRefresh();
      refreshHeavyData();
      api.get('/reports').then(res => {
        if (Array.isArray(res.data)) setBlotters(res.data);
      }).catch(() => { });
    };

    const onPaymentEvent = () => {
      refreshHeavyData();
      refreshKpiOnly();
    };

    const onAnnouncementDeleted = ({ id }) => {
      if (!id) return;
      setAnnouncements((prev) => {
        const next = prev.filter((a) => String(a.announcement_id || a.id) !== String(id));
        setKpis((kpis) =>
          kpis.map((k) =>
            k.rawLabel === 'Active Alerts'
              ? { ...k, rawValue: next.length, value: String(next.length) }
              : k
          )
        );
        return next;
      });
    };

    socket.on('system_alert', onCoreEvent);
    socket.on('violation_created', onCoreEvent);
    socket.on('announcement_published', onCoreEvent);
    socket.on('announcement_deleted', onAnnouncementDeleted);
    socket.on('payment_completed', onPaymentEvent);

    const onViolationUpdated = ({ violation_id, status, severity, payment_method }) => {
      if (!violation_id) return;
      if (status === 'Rejected') {
        // Rejected violations are removed from the system
        setViolations((prev) => prev.filter((v) => v.violation_id !== violation_id));
      } else {
        setViolations((prev) =>
          prev.map((v) =>
            v.violation_id === violation_id
              ? {
                ...v,
                status: status ?? v.status,
                severity: severity ?? v.severity,
                payment_method: payment_method ?? v.payment_method
              }
              : v
          )
        );
      }
      refreshHeavyData();
      refreshKpiOnly();
    };

    socket.on('violation_updated', onViolationUpdated);

    const onNotificationReceived = (notif) => {
      if (!mounted) return;
      setNotifications((prev) => [notif, ...prev].slice(0, 50));
      setUnreadCount((c) => c + 1);
    };
    socket.on('notification_received', onNotificationReceived);

    const onResidentRegistered = () => {
      // Refresh registry data when a new resident signs up
      api.get('/residents').then((r) => {
        if (Array.isArray(r.data)) setRegistryResidents(r.data);
      }).catch(() => { });
      api.get('/residents/stats').then((r) => {
        if (r.data) setRegistryStats(r.data);
      }).catch(() => { });
    };
    socket.on('resident_registered', onResidentRegistered);

    fetchHeavyData();
    refreshHeavyData();

    api.get('/notifications?limit=30').then((res) => {
      if (!mounted) return;
      const items = res.data?.items || [];
      setNotifications(items);
      setUnreadCount(items.filter((n) => !n.is_read).length);
    }).catch(() => { });

    return () => {
      mounted = false;
      clearRefreshTimer();
      socket.off('system_alert', onCoreEvent);
      socket.off('violation_created', onCoreEvent);
      socket.off('announcement_published', onCoreEvent);
      socket.off('announcement_deleted', onAnnouncementDeleted);
      socket.off('payment_completed', onPaymentEvent);
      socket.off('violation_updated', onViolationUpdated);
      socket.off('notification_received', onNotificationReceived);
      socket.off('resident_registered', onResidentRegistered);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('captain-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(null), 2600);
  };

  const approveViolation = async (violation) => {
    const id = violation.violation_id;
    setViolations((prev) =>
      prev.map((v) =>
        v.violation_id === id
          ? { ...v, status: 'Awaiting Payment', captain_id: user?.user_id }
          : v
      )
    );
    try {
      await api.put(`/violations/${id}/status`, { status: 'Awaiting Payment' });
      notify('Violation approved — moved to payment queue');
      api.get('/dashboard/kpi').catch(() => { });
      api.get('/dashboard/leaderboard').then(r => { if (Array.isArray(r.data)) setLeaderboard(r.data); }).catch(() => { });
    } catch (error) {
      setViolations((prev) =>
        prev.map((v) =>
          v.violation_id === id ? { ...v, status: violation.status } : v
        )
      );
      const msg = error?.response?.data?.error || 'Unable to approve violation';
      notify(msg, 'error');
    }
  };

  const closeViolation = async (violation) => {
    const residentName = violation.Resident?.full_name || 'this resident';
    const confirmed = window.confirm(
      `Close case #${violation.violation_id} for ${residentName}?\n\nThis will mark the violation as Closed/Settled and the linked fine as paid. This action cannot be undone.`
    );
    if (!confirmed) return;

    const id = violation.violation_id;
    setViolations((prev) =>
      prev.map((v) =>
        v.violation_id === id ? { ...v, status: 'Closed/Settled' } : v
      )
    );
    try {
      await api.put(`/violations/${id}/close`);
      notify('Case closed and marked as settled');
      api.get('/dashboard/leaderboard').then(r => { if (Array.isArray(r.data)) setLeaderboard(r.data); }).catch(() => { });
      api.get('/payments/live?limit=12').then(r => { if (Array.isArray(r.data)) setPaymentsFeed(r.data); }).catch(() => { });
    } catch (error) {
      setViolations((prev) =>
        prev.map((v) =>
          v.violation_id === id ? { ...v, status: violation.status } : v
        )
      );
      const msg = error?.response?.data?.error || 'Unable to close case';
      notify(msg, 'error');
    }
  };

  const rejectViolation = async (violation) => {
    const residentName = violation.Resident?.full_name || 'this resident';
    const confirmed = window.confirm(
      `Reject and dismiss violation #${violation.violation_id} for ${residentName}?\n\nThis will permanently remove the violation from the system. This action cannot be undone.`
    );
    if (!confirmed) return;

    const id = violation.violation_id;
    // Optimistic removal
    setViolations((prev) => prev.filter((v) => v.violation_id !== id));

    try {
      await api.delete(`/violations/${id}/reject`);
      notify('Violation rejected and dismissed');
      api.get('/dashboard/kpi').catch(() => { });
      api.get('/dashboard/leaderboard').then(r => { if (Array.isArray(r.data)) setLeaderboard(r.data); }).catch(() => { });
    } catch (error) {
      // Roll back — re-insert
      setViolations((prev) => {
        const exists = prev.some((v) => v.violation_id === id);
        return exists ? prev : [...prev, violation];
      });
      const msg = error?.response?.data?.error || 'Unable to reject violation';
      notify(msg, 'error');
    }
  };

  const publishAnnouncement = async () => {
    const { title, content, priority } = announcementDraft;
    if (!title.trim() || !content.trim()) {
      notify('Title and content are required', 'error');
      return;
    }

    try {
      await api.post('/announcements', {
        title: title.trim(),
        content: content.trim(),
        priority,
        published_by: user?.entity_id || user?.user_id || user?.id
      });
      setAnnouncementDraft(DEFAULT_ANNOUNCEMENT);
      setShowAnnouncementComposer(false);
      notify('Announcement sent to residents and staff');
    } catch (error) {
      notify('Unable to publish announcement', 'error');
    }
  };

  const deleteAnnouncement = async (announcementId) => {
    const id = String(announcementId);

    setAnnouncements((prev) => {
      const next = prev.filter((a) => String(a.announcement_id || a.id) !== id);
      setKpis((kpis) =>
        kpis.map((k) =>
          k.rawLabel === 'Active Alerts'
            ? { ...k, rawValue: next.length, value: String(next.length) }
            : k
        )
      );
      return next;
    });

    try {
      await api.delete(`/announcements/${id}`);
      notify('Announcement removed');
    } catch (error) {
      notify('Unable to delete announcement', 'error');
      api.get('/announcements').then((res) => {
        if (Array.isArray(res.data)) setAnnouncements(res.data);
      }).catch(() => { });
    }
  };

  // ── Profile helpers ──────────────────────────────────────
  useEffect(() => {
    if (user) {
      setProfileForm({ full_name: user.full_name || '', contact_no: user.contact_no || '' });
    }
  }, [user?.full_name, user?.contact_no]);

  const saveProfile = async () => {
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const { data } = await api.patch('/auth/me', profileForm);
      if (typeof updateUser === 'function' && data.user) {
        const token = localStorage.getItem('token');
        updateUser({ token, user: data.user });
      }
      setProfileMsg({ type: 'success', text: 'Profile saved successfully' });
      notify('Profile updated');
    } catch (error) {
      const msg = error?.response?.data?.error || 'Unable to save profile';
      setProfileMsg({ type: 'error', text: msg });
    } finally {
      setProfileSaving(false);
    }
  };

  const changePassword = async () => {
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordMsg({ type: 'error', text: 'Passwords do not match' });
      return;
    }
    setPasswordSaving(true);
    setPasswordMsg(null);
    try {
      await api.patch('/auth/change-password', {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password
      });
      setPasswordMsg({ type: 'success', text: 'Password changed successfully' });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      setPasswordMsg({ type: 'error', text: error?.response?.data?.error || 'Unable to change password' });
    } finally {
      setPasswordSaving(false);
    }
  };

  // ── Notification helpers ─────────────────────────────────
  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch { }
  };

  const markOneRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => n.notification_id === id ? { ...n, is_read: true } : n));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch { }
  };

  // ── Residents Registry helpers ───────────────────────────
  const loadRegistry = useCallback(async (search = '') => {
    setRegistryLoading(true);
    try {
      const [resRes, statsRes] = await Promise.all([
        api.get(`/residents${search ? `?search=${encodeURIComponent(search)}` : ''}`),
        api.get('/residents/stats')
      ]);
      setRegistryResidents(Array.isArray(resRes.data) ? resRes.data : []);
      if (statsRes.data) setRegistryStats(statsRes.data);
    } catch {
      setRegistryResidents([]);
    } finally {
      setRegistryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'Residents') {
      const t = setTimeout(() => loadRegistry(registrySearch), 300);
      return () => clearTimeout(t);
    }
  }, [activeTab, registrySearch, loadRegistry]);

  const loadResidentDetail = async (residentId) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/residents/${residentId}/detail`);
      setResidentDetail(data);
    } catch {
      setResidentDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  // ── toggleVerify — Verify patches the resident; Revoke permanently deletes them ──
  const toggleVerify = async (residentId) => {
    const resident = registryResidents.find((r) => r.resident_id === residentId);
    if (!resident) return;

    // ── REVOKE: remove resident from the system entirely ──
    if (resident.verified) {
      const ok = window.confirm(
        `Remove ${resident.full_name} from the system?\n\nThis will permanently delete their record and cannot be undone.`
      );
      if (!ok) return;

      setVerifyingId(residentId);

      // Optimistic removal
      setRegistryResidents((prev) => prev.filter((r) => r.resident_id !== residentId));
      setRegistryStats((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        verified: Math.max(0, prev.verified - 1),
      }));

      try {
        await api.delete(`/residents/${residentId}`);
        notify(`${resident.full_name} has been removed from the system`);
        // Close detail modal if it was open for this resident
        if (residentDetail?.resident_id === residentId) setResidentDetail(null);
        if (selectedResidentId === residentId) setSelectedResidentId(null);
      } catch (error) {
        // Roll back — re-insert the resident and restore stats
        setRegistryResidents((prev) => {
          const already = prev.some((r) => r.resident_id === residentId);
          return already ? prev : [...prev, resident].sort((a, b) => a.full_name.localeCompare(b.full_name));
        });
        setRegistryStats((prev) => ({
          ...prev,
          total: prev.total + 1,
          verified: prev.verified + 1,
        }));
        notify(error?.response?.data?.error || 'Unable to remove resident', 'error');
      } finally {
        setVerifyingId(null);
      }
      return;
    }

    // ── VERIFY: patch the resident's verified flag ──
    setVerifyingId(residentId);
    setRegistryResidents((prev) =>
      prev.map((r) => r.resident_id === residentId ? { ...r, verified: true } : r)
    );
    setRegistryStats((prev) => ({
      ...prev,
      verified: prev.verified + 1,
      unverified: Math.max(0, prev.unverified - 1),
    }));

    try {
      const { data } = await api.patch(`/residents/${residentId}/verify`);
      setRegistryResidents((prev) =>
        prev.map((r) =>
          r.resident_id === residentId
            ? { ...r, verified: data.resident.verified, verified_by: data.resident.verified_by, verified_at: data.resident.verified_at }
            : r
        )
      );
      if (residentDetail?.resident_id === residentId) {
        setResidentDetail((prev) => (prev ? { ...prev, ...data.resident } : prev));
      }
      notify(data.message);
    } catch (error) {
      // Roll back verify
      setRegistryResidents((prev) =>
        prev.map((r) => r.resident_id === residentId ? { ...r, verified: false } : r)
      );
      setRegistryStats((prev) => ({
        ...prev,
        verified: Math.max(0, prev.verified - 1),
        unverified: prev.unverified + 1,
      }));
      notify(error?.response?.data?.error || 'Verification failed', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const kpiCards = kpis.length ? kpis : FALLBACK_KPIS;
  const violationColumns = {
    reported: selectViolations(filteredViolations, 'Pending Approval'),
    actioned: selectViolations(filteredViolations, 'Awaiting Payment'),
    resolved: selectViolations(filteredViolations, 'Closed/Settled')
  };

  return (
    <div className={`flex h-screen font-sans overflow-hidden transition-colors duration-500 ${theme} selection:bg-blue-500/30`}>
      {toast && (
        <div className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3 text-sm font-bold shadow-2xl ${toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
          {toast.message}
        </div>
      )}

      <aside className={`w-[260px] flex flex-col z-30 border-r ${darkMode ? 'border-white/10 bg-slate-900/50 backdrop-blur-xl' : 'border-slate-200 bg-white/80 backdrop-blur-xl'}`}>
        <div className="p-6 pt-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tighter leading-none">CAPTAIN</h1>
              <p className={`text-[9px] font-black uppercase tracking-widest ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>Command Center</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto">
          {TABS.map((tab) => (
            <NavItem
              key={tab}
              active={activeTab === tab}
              icon={tabIcon(tab)}
              label={tabLabel(tab)}
              onClick={() => setActiveTab(tab)}
              dark={darkMode}
            />
          ))}
        </nav>

        <div className="p-6 mt-auto space-y-4">
          <button onClick={() => setDarkMode((value) => !value)} className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all text-xs font-bold ${darkMode ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
            {darkMode ? <Zap size={16} className="text-amber-400" /> : <Lock size={16} />}
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button onClick={async () => {
            try { await import('../utils/api').then(m => m.default.post('/auth/logout')); } catch { }
            if (typeof onLogout === 'function') onLogout();
            else if (typeof updateUser === 'function') updateUser(null);
            else { localStorage.removeItem('token'); localStorage.removeItem('authUser'); window.location.href = '/'; }
          }} className="flex items-center gap-3 w-full p-3 rounded-xl transition-all text-xs font-bold text-rose-500 hover:bg-rose-500/10">
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-20 px-8 flex items-center justify-between z-40 relative border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className={`text-xs font-black uppercase tracking-[0.2em] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Live Data Sync</span>
            {errorBanner ? <span className="text-[10px] font-bold text-amber-400">{errorBanner}</span> : null}
          </div>
          <div className="flex items-center gap-6">
            {/* Real-time Notification Center */}
            <div className="relative">
              <button
                onClick={() => setShowNotifPanel((prev) => !prev)}
                className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifPanel && (
                <div className={`absolute right-0 top-12 w-80 rounded-3xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${darkMode ? 'bg-[#1a1d26] border border-white/10 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>
                  <div className={`px-5 py-4 border-b flex justify-between items-center ${darkMode ? 'border-white/5' : 'border-slate-100'}`}>
                    <p className="text-xs font-black uppercase tracking-widest">Notifications</p>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-[10px] font-bold text-blue-500 hover:text-blue-400 transition-all">Mark all read</button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center">
                        <Bell size={24} className="mx-auto opacity-20 mb-2" />
                        <p className="text-xs opacity-50">No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.notification_id || n.id}
                          onClick={() => { if (!n.is_read) markOneRead(n.notification_id || n.id); }}
                          className={`px-5 py-3 border-b cursor-pointer transition-colors ${darkMode ? 'border-white/5' : 'border-slate-50'} ${n.is_read ? 'opacity-60' : darkMode ? 'bg-blue-500/10' : 'bg-blue-50 text-slate-900'}`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <p className={`text-xs font-bold leading-tight ${n.is_read ? '' : 'text-blue-600 dark:text-blue-400'}`}>{n.title}</p>
                            <span className="text-[9px] opacity-50 whitespace-nowrap ml-2">{formatDate(n.created_at || new Date())}</span>
                          </div>
                          <p className={`text-[11px] leading-relaxed line-clamp-2 ${darkMode ? 'opacity-70' : 'text-slate-600'}`}>{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-white/20" />

            <button onClick={() => setActiveTab('Profile')} className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity">
              <div className="hidden md:block">
                <p className="text-xs font-bold">{user?.full_name || 'Captain'}</p>
                <p className={`text-[10px] uppercase font-black tracking-widest ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>Authorized</p>
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-emerald-500 overflow-hidden flex items-center justify-center bg-gradient-to-br from-blue-500 to-emerald-500 text-white font-black">
                {(user?.full_name || 'C').charAt(0).toUpperCase()}
              </div>
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <main className="flex-1 overflow-y-auto p-8 pt-2">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {kpiCards.map((kpi) => (
                <div key={kpi.id} className={`p-5 rounded-2xl border ${cardGlass} group hover:scale-[1.02] transition-transform`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{kpi.label}</p>
                  <div className="flex items-end justify-between gap-4">
                    <h3 className={`text-2xl font-black ${colorClass(kpi.color, darkMode)}`}>{kpi.value}</h3>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${darkMode ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700'}`}>{kpi.trend}</span>
                  </div>
                </div>
              ))}
            </div>

            {loading && <div className="grid grid-cols-1 md:grid-cols-2 gap-6"><LoadingCard className={cardGlass} /><LoadingCard className={cardGlass} /></div>}

            {activeTab === 'Overview' && !loading && (
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className={`p-8 rounded-[32px] border ${cardGlass} min-h-[300px] flex flex-col justify-between`}>
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h3 className="font-bold uppercase tracking-widest text-[10px] opacity-60">Revenue vs Violations (Q2)</h3>
                        <p className="text-[10px] opacity-40">Cross-check collection effort and incident activity.</p>
                      </div>
                      <Activity size={18} className="opacity-50" />
                    </div>
                    <div className="flex-1 flex items-end justify-between gap-2 opacity-80">
                      {FALLBACK_REVENUE.map((item, index) => (
                        <div key={index} className="w-full flex flex-col items-center gap-2">
                          <div className="w-full flex items-end gap-1 h-44">
                            <div className="w-1/2 bg-gradient-to-t from-blue-600/50 to-blue-400/80 rounded-t-lg" style={{ height: `${item.vio}%` }} />
                            <div className="w-1/2 bg-gradient-to-t from-emerald-600/50 to-emerald-400/80 rounded-t-lg" style={{ height: `${item.rev}%` }} />
                          </div>
                          <span className="text-[10px] font-bold opacity-50">{item.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`p-8 rounded-[32px] border ${cardGlass}`}>
                    <h3 className="font-bold uppercase tracking-widest text-[10px] opacity-60 mb-6">Command Actions</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <CommandBtn icon={<Megaphone size={24} />} label="Broadcast" desc="Send Alert" onClick={() => setActiveTab('Alerts')} dark={darkMode} />
                      <CommandBtn icon={<Grid size={24} />} label="Kanban" desc="Manage Violations" onClick={() => setActiveTab('Violations')} dark={darkMode} />
                      <CommandBtn icon={<BarChart3 size={24} />} label="Generate Report" desc="COA Template" onClick={() => setActiveTab('Reports')} dark={darkMode} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <QuickMetricPanel title="Violation Mix" subtitle={`${kpiSnapshot.pendingViolations} pending • ${kpiSnapshot.awaitingPaymentViolations} under review • ${kpiSnapshot.resolvedViolations} resolved`} icon={<ShieldAlert size={18} />} dark={darkMode} glass={cardGlass} />
                  <QuickMetricPanel title="Collection Status" subtitle={`${formatCurrency(kpiSnapshot.totalEarnings)} total settled collections`} icon={<Wallet size={18} />} dark={darkMode} glass={cardGlass} />
                  <QuickMetricPanel title="Resident Reach" subtitle={`${kpiSnapshot.totalResidents} residents currently in database`} icon={<TrendingUp size={18} />} dark={darkMode} glass={cardGlass} />
                </div>
              </div>
            )}

            {activeTab === 'Violations' && (
              <div className="h-full flex flex-col animate-in fade-in duration-500">
                <div className="mb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                  <div>
                    <h2 className="text-3xl font-black tracking-tighter">Violation Board</h2>
                    <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Track incidents from reported to settled, synced live with tanod and residents.</p>
                  </div>
                  <div className="relative w-full lg:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" size={16} />
                    <input value={query} onChange={(event) => setQuery(event.target.value)} type="text" placeholder="Search incidents..." className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm outline-none transition-all ${darkMode ? 'bg-white/5 border border-white/10 focus:border-blue-500' : 'bg-white border border-slate-200 focus:border-blue-500'}`} />
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 overflow-hidden">
                  <KanbanColumn title="Reported (New)" count={violationColumns.reported.length} data={violationColumns.reported} dark={darkMode} glass={cardGlass} onApprove={approveViolation} onReject={rejectViolation} onClose={closeViolation} />
                  <KanbanColumn title="Under Review" count={violationColumns.actioned.length} data={violationColumns.actioned} dark={darkMode} glass={cardGlass} onApprove={approveViolation} onReject={rejectViolation} onClose={closeViolation} />
                  <KanbanColumn title="Resolved / Paid" count={violationColumns.resolved.length} data={violationColumns.resolved} dark={darkMode} glass={cardGlass} onApprove={approveViolation} onReject={rejectViolation} onClose={closeViolation} />
                </div>
              </div>
            )}

            {activeTab === 'Blotter Desk' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="mb-6">
                  <h2 className="text-3xl font-black tracking-tighter">Blotter Desk</h2>
                  <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Official blotters filed securely by residents, strictly accessible only to the Captain.</p>
                </div>

                <div className="space-y-4">
                  {blotters.length === 0 ? (
                    <div className={`p-8 rounded-[32px] border border-dashed text-center ${darkMode ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
                      <p className="text-sm font-semibold">No active blotter reports.</p>
                    </div>
                  ) : blotters.map(b => (
                    <div key={b.report_id} className={`p-6 rounded-2xl border ${darkMode ? 'bg-black/20 border-rose-500/30' : 'bg-rose-50 border-rose-200'} flex flex-col md:flex-row md:items-center gap-4`}>
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 bg-rose-500 text-white shadow-lg shadow-rose-500/20">
                        <ShieldAlert size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${darkMode ? 'text-rose-400' : 'text-rose-600'}`}>BLT-{b.report_id}</span>
                          {b.anonymous && <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-900 text-white">Confidential Identity</span>}
                        </div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">{b.type}</p>
                        <p className={`text-xs mt-1 mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{b.description}</p>
                        <p className="text-[10px] font-medium opacity-60">Reported by: {b.anonymous ? 'Protected (Anonymous)' : (b.Resident?.full_name || 'Resident')}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${(b.status || '').toLowerCase() === 'resolved' ? 'bg-emerald-500 text-white' :
                          (b.status || '').toLowerCase() === 'under review' ? 'bg-blue-500 text-white' :
                            'bg-amber-500 text-white'
                          }`}>{b.status}</span>
                        <span className="text-[9px] font-mono opacity-50">{new Date(b.created_at).toLocaleDateString()}</span>

                        {b.status !== 'Resolved' && b.status !== 'Dismissed' && (
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={async () => {
                                setBlotters(prev => prev.map(r =>
                                  r.report_id === b.report_id ? { ...r, status: 'Under Review' } : r
                                ));
                                try {
                                  await api.patch(`/reports/${b.report_id}/status`, { status: 'Under Review' });
                                } catch {
                                  api.get('/reports').then(res => {
                                    if (Array.isArray(res.data)) setBlotters(res.data);
                                  }).catch(() => { });
                                }
                              }}
                              className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded transition-all ${darkMode ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                            >Review</button>
                            <button
                              onClick={async () => {
                                setBlotters(prev => prev.map(r =>
                                  r.report_id === b.report_id ? { ...r, status: 'Resolved' } : r
                                ));
                                try {
                                  await api.patch(`/reports/${b.report_id}/status`, { status: 'Resolved' });
                                } catch {
                                  api.get('/reports').then(res => {
                                    if (Array.isArray(res.data)) setBlotters(res.data);
                                  }).catch(() => { });
                                }
                              }}
                              className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded transition-all ${darkMode ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                            >Resolve</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'Alerts' && (
              <div className="h-full flex flex-col animate-in fade-in duration-500">
                <div className="mb-6">
                  <h2 className="text-3xl font-black tracking-tighter">Broadcast Center</h2>
                  <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Announcements are pushed to residents and kept in sync with tanod dashboards.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className={`p-6 rounded-[32px] border flex flex-col ${cardGlass}`}>
                    <h3 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-6">New Alert</h3>
                    <div className="space-y-4 flex-1">
                      <input value={announcementDraft.title} onChange={(event) => setAnnouncementDraft((prev) => ({ ...prev, title: event.target.value }))} type="text" placeholder="Alert Title" className={`w-full p-4 rounded-2xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border border-white/10' : 'bg-slate-100 border border-slate-200'}`} />
                      <textarea value={announcementDraft.content} onChange={(event) => setAnnouncementDraft((prev) => ({ ...prev, content: event.target.value }))} placeholder="Write message..." className={`w-full h-40 p-4 rounded-2xl text-sm outline-none resize-none ${darkMode ? 'bg-black/20 border border-white/10' : 'bg-slate-100 border border-slate-200'}`} />
                      <div className="flex gap-2 flex-wrap">
                        {['High', 'Normal', 'Low'].map((priority) => (
                          <button key={priority} onClick={() => setAnnouncementDraft((prev) => ({ ...prev, priority }))} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer border ${announcementDraft.priority === priority ? 'bg-blue-600 text-white border-blue-600' : darkMode ? 'bg-white/10 text-white border-white/20' : 'bg-slate-200 text-slate-700 border-slate-300'}`}>{priority}</button>
                        ))}
                      </div>
                    </div>
                    <button onClick={publishAnnouncement} className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all mt-4 flex items-center justify-center gap-2"><Send size={16} /> Broadcast Now</button>
                  </div>

                  <div className={`p-6 rounded-[32px] border ${cardGlass}`}>
                    <h3 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-6">Active Broadcasts</h3>
                    <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                      {announcements.length === 0 ? (
                        <div className={`p-5 rounded-2xl border border-dashed text-center ${darkMode ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
                          <p className="text-sm font-semibold">No active announcements.</p>
                          <p className="text-xs mt-1 opacity-80">Broadcast updates will appear here once posted.</p>
                        </div>
                      ) : announcements.map((announcement) => (
                        <div key={announcement.announcement_id || announcement.id || announcement.title} className={`p-5 rounded-2xl border ${darkMode ? 'bg-black/20 border-rose-500/30' : 'bg-rose-50 border-rose-200'}`}>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                            <span className={`text-[10px] font-black uppercase tracking-widest ${darkMode ? 'text-rose-400' : 'text-rose-600'}`}>{announcement.priority || 'Normal'}</span>
                          </div>
                          <p className="text-xs font-bold mb-2">{announcement.title}</p>
                          <p className="text-xs opacity-80 mb-3">{announcement.content}</p>
                          <div className="flex items-center justify-between">
                            <p className="text-[9px] font-mono opacity-50">{formatDate(announcement.created_at || announcement.date)}</p>
                            <button onClick={() => deleteAnnouncement(announcement.announcement_id || announcement.id)} className="text-rose-400 text-[10px] font-black uppercase tracking-widest">Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`p-6 rounded-[32px] border ${cardGlass}`}>
                    <h3 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-6">Engagement Analytics</h3>
                    <div className="space-y-6">
                      <div>
                        <div className="flex justify-between items-end mb-2">
                          <span className="text-xs font-bold opacity-80">Reach Rate</span>
                          <span className="text-xl font-black text-emerald-500">84%</span>
                        </div>
                        <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden"><div className="w-[84%] h-full bg-emerald-500" /></div>
                      </div>
                      <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-500/20">
                        <Activity size={20} className="text-blue-500 mb-2" />
                        <p className="text-xs font-bold mb-1">Live sync enabled</p>
                        <p className="text-[10px] opacity-60">Broadcasts update other roles in real time through Socket.IO.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Fines' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
                <div className={`p-6 rounded-[32px] border ${cardGlass} lg:col-span-2`}>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-3xl font-black tracking-tighter">Fines Ledger</h2>
                      <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Recent settlements synced from the payment gateway.</p>
                    </div>
                    <Wallet className="text-emerald-500" />
                  </div>
                  <div className="space-y-4">
                    {paymentsFeed.length === 0 ? (
                      <div className={`p-5 rounded-2xl border border-dashed text-center ${darkMode ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
                        <p className="text-sm font-semibold">No payment records yet.</p>
                        <p className="text-xs mt-1 opacity-80">Settled payments will appear in this ledger.</p>
                      </div>
                    ) : paymentsFeed.map((payment, index) => (
                      <div key={payment.payment_id || payment.id || index} className={`p-4 rounded-2xl border ${darkMode ? 'bg-black/20 border-white/5' : 'bg-white border-slate-100 shadow-sm'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>{formatCurrency(payment.amount)}</span>
                          <span className="text-[9px] font-mono opacity-50">{formatDate(payment.created_at || payment.time)}</span>
                        </div>
                        <p className="text-xs font-bold">{payment.type || payment.reference || 'Payment'}</p>
                        <p className="text-[10px] opacity-60 mt-1">Paid by {payment.name || payment.payer_name || payment.Resident?.full_name || 'Resident'}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`p-6 rounded-[32px] border ${cardGlass}`}>
                  <h3 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-6 flex items-center gap-2"><Smartphone size={14} /> Leaderboard</h3>
                  <div className="space-y-4">
                    {leaderboard.length === 0 ? (
                      <div className={`p-5 rounded-2xl border border-dashed text-center ${darkMode ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
                        <p className="text-sm font-semibold">No resident records yet.</p>
                      </div>
                    ) : leaderboard.map((row, index) => (
                      <div key={row.resident_id || index} className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 p-4">
                        <div>
                          <p className="font-bold text-sm">{row.full_name || row.name || 'Resident'}</p>
                          <p className="text-[10px] opacity-60">{formatCurrency(row.outstanding || 0)} outstanding</p>
                        </div>
                        <span className="text-[10px] font-black text-amber-500">#{index + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Reports' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="mb-6">
                  <h2 className="text-3xl font-black tracking-tighter">COA & Financial Reports</h2>
                  <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Generate official documents and export summaries for municipal review.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <ReportCard title="Q1 2026 Financial Digest" desc="Complete breakdown of fines, fees, and operational expenses." icon={<BarChart3 />} dark={darkMode} glass={cardGlass} />
                  <ReportCard title="Monthly Incident Report" desc="Blotter statistics and resolution metrics." icon={<ShieldAlert />} dark={darkMode} glass={cardGlass} />
                  <ReportCard title="Inventory & Assets" desc="Current list of barangay-owned equipment." icon={<Briefcase />} dark={darkMode} glass={cardGlass} />
                </div>

                <div className={`mt-8 p-8 rounded-[32px] border ${cardGlass} min-h-64 flex flex-col items-center justify-center opacity-50`}>
                  <BarChart3 size={48} className="mb-4" />
                  <p className="font-bold uppercase tracking-widest text-xs">Visual Analytics Engine Loading...</p>
                </div>
              </div>
            )}

            {activeTab === 'Profile' && (
              <div className="space-y-8 animate-in fade-in duration-500 max-w-3xl">
                <div className="mb-6">
                  <h2 className="text-3xl font-black tracking-tighter">Account Settings</h2>
                  <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Manage your profile and update credentials without page reload.</p>
                </div>

                <div className={`p-8 rounded-[32px] border ${cardGlass}`}>
                  <h3 className="text-xs font-black uppercase tracking-widest opacity-60 mb-6">Profile Information</h3>
                  {profileMsg && (
                    <div className={`mb-6 p-4 rounded-xl text-xs font-bold ${profileMsg.type === 'error' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>
                      {profileMsg.text}
                    </div>
                  )}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-2">Full Name</label>
                      <input value={profileForm.full_name} onChange={e => setProfileForm(p => ({ ...p, full_name: e.target.value }))} className={`w-full p-4 rounded-xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'} border focus:border-blue-500 transition-colors`} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-2">Contact Number</label>
                      <input value={profileForm.contact_no} onChange={e => setProfileForm(p => ({ ...p, contact_no: e.target.value }))} className={`w-full p-4 rounded-xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'} border focus:border-blue-500 transition-colors`} />
                    </div>
                    <button onClick={saveProfile} disabled={profileSaving} className="px-6 py-3 bg-blue-600 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-blue-500 disabled:opacity-50 mt-2 flex items-center gap-2 transition-colors"><Save size={16} /> {profileSaving ? 'Saving...' : 'Save Profile'}</button>
                  </div>
                </div>

                <div className={`p-8 rounded-[32px] border ${cardGlass}`}>
                  <h3 className="text-xs font-black uppercase tracking-widest opacity-60 mb-6">Security</h3>
                  {passwordMsg && (
                    <div className={`mb-6 p-4 rounded-xl text-xs font-bold ${passwordMsg.type === 'error' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>
                      {passwordMsg.text}
                    </div>
                  )}
                  <div className="space-y-4">
                    <input type="password" placeholder="Current Password" value={passwordForm.current_password} onChange={e => setPasswordForm(p => ({ ...p, current_password: e.target.value }))} className={`w-full p-4 rounded-xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'} border focus:border-blue-500 transition-colors`} />
                    <input type="password" placeholder="New Password" value={passwordForm.new_password} onChange={e => setPasswordForm(p => ({ ...p, new_password: e.target.value }))} className={`w-full p-4 rounded-xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'} border focus:border-blue-500 transition-colors`} />
                    <input type="password" placeholder="Confirm New Password" value={passwordForm.confirm_password} onChange={e => setPasswordForm(p => ({ ...p, confirm_password: e.target.value }))} className={`w-full p-4 rounded-xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'} border focus:border-blue-500 transition-colors`} />
                    <button onClick={changePassword} disabled={passwordSaving} className="px-6 py-3 bg-slate-800 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-slate-700 disabled:opacity-50 mt-2 flex items-center gap-2 transition-colors"><Lock size={16} /> {passwordSaving ? 'Updating...' : 'Change Password'}</button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Residents' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="flex justify-between items-end mb-6">
                  <div>
                    <h2 className="text-3xl font-black tracking-tighter">Residents Registry</h2>
                    <p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Manage centralized resident records and verification statuses.</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className={`p-5 rounded-2xl border ${cardGlass}`}>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Total Residents</p>
                    <p className="text-2xl font-black">{registryStats.total}</p>
                  </div>
                  <div className={`p-5 rounded-2xl border ${cardGlass}`}>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 text-emerald-500">Verified</p>
                    <p className="text-2xl font-black text-emerald-500">{registryStats.verified}</p>
                  </div>
                  <div className={`p-5 rounded-2xl border ${cardGlass}`}>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Unverified</p>
                    <p className="text-2xl font-black">{registryStats.unverified}</p>
                  </div>
                  <div className={`p-5 rounded-2xl border ${cardGlass}`}>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 text-rose-500">W/ Outstanding</p>
                    <p className="text-2xl font-black text-rose-500">{registryStats.withOutstandingFines}</p>
                  </div>
                </div>

                <div className={`rounded-[32px] border ${cardGlass} overflow-hidden flex flex-col`}>
                  <div className={`p-6 border-b flex justify-between items-center ${darkMode ? 'border-white/5 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
                    <div className="relative w-72">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" size={16} />
                      <input value={registrySearch} onChange={(e) => setRegistrySearch(e.target.value)} placeholder="Search registry..." className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm font-semibold outline-none transition-colors ${darkMode ? 'bg-black/20 border border-white/10 focus:border-blue-500' : 'bg-white border border-slate-200 focus:border-blue-500'}`} />
                    </div>
                    {registryLoading && <div className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className={`text-[10px] font-black uppercase tracking-widest opacity-60 border-b ${darkMode ? 'border-white/5' : 'border-slate-100'}`}>
                          <th className="px-6 py-4">Name</th>
                          <th className="px-6 py-4">Contact</th>
                          <th className="px-6 py-4">Violations</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm font-semibold">
                        {registryResidents.map((r) => (
                          <tr key={r.resident_id} className={`border-b last:border-none transition-colors ${darkMode ? 'border-white/5 hover:bg-white/5' : 'border-slate-50 hover:bg-slate-50'}`}>
                            <td className="px-6 py-4">{r.full_name}</td>
                            <td className="px-6 py-4 opacity-70">{r.contact_no || '-'}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded text-[10px] font-black ${r.outstanding > 0 ? 'bg-rose-500/10 text-rose-500' : 'opacity-50'}`}>
                                {r.violation_count} cases
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {r.verified ? (
                                <span className="flex items-center gap-1 text-[10px] font-black text-emerald-500 uppercase tracking-widest"><BadgeCheck size={14} /> Verified</span>
                              ) : (
                                <span className="flex items-center gap-1 text-[10px] font-black opacity-50 uppercase tracking-widest"><Clock size={14} /> Pending</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button onClick={() => setSelectedResidentId(r.resident_id)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors ${darkMode ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                                  History
                                </button>
                                <button
                                  onClick={() => toggleVerify(r.resident_id)}
                                  disabled={verifyingId === r.resident_id}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors ${r.verified
                                    ? darkMode
                                      ? 'bg-white/10 text-white hover:bg-rose-500/20 hover:text-rose-400'
                                      : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600'
                                    : 'bg-blue-600 text-white hover:bg-blue-500'
                                    }`}
                                >
                                  {verifyingId === r.resident_id ? '...' : r.verified ? 'Revoke' : 'Verify'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </main>

          <aside className={`w-[280px] border-l hidden lg:flex flex-col z-20 ${darkMode ? 'border-white/10 bg-slate-900/30' : 'border-slate-200 bg-white/50'}`}>
            <div className="p-6 border-b border-white/10">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center gap-3 transition-all ${darkMode ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md'}`}>
                  <Plus size={16} /> New Blotter
                </button>
                <button onClick={() => setShowResidentLookup(true)} className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center gap-3 transition-all border ${darkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                  <Search size={16} /> Lookup Resident
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 flex items-center gap-2"><Radio size={14} /> Live Feed</h3>
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              </div>

              <div className="space-y-4">
                {(paymentsFeed || []).slice(0, 6).map((tx, index) => (
                  <div key={tx.payment_id || tx.id || index} className={`p-4 rounded-2xl border transition-transform hover:-translate-y-1 ${darkMode ? 'bg-black/20 border-white/5 hover:border-blue-500/30' : 'bg-white border-slate-100 shadow-sm'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-black uppercase tracking-widest ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>{formatCurrency(tx.amount)}</span>
                      <span className="text-[9px] font-mono opacity-50">{formatDate(tx.created_at || tx.time)}</span>
                    </div>
                    <p className="text-xs font-bold">{tx.type || tx.reference || 'Payment'}</p>
                    <p className="text-[10px] opacity-60 mt-1">Paid by {tx.name || tx.payer_name || 'Resident'}</p>
                  </div>
                ))}
                {paymentsFeed.length === 0 ? (
                  <div className={`p-4 rounded-2xl border border-dashed text-center ${darkMode ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
                    <p className="text-xs font-semibold">No live payment activity yet.</p>
                  </div>
                ) : null}
              </div>

              <div className={`mt-8 p-5 rounded-2xl border ${darkMode ? 'bg-gradient-to-br from-emerald-500/10 to-cyan-600/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'}`}>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-500 flex items-center gap-2 mb-3">Collection Snapshot</h4>
                <p className="text-xl font-black">{formatCurrency(kpiSnapshot.totalEarnings)}</p>
                <p className="text-[10px] opacity-70 mt-1">Total paid fines synced from resident transactions.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {showAnnouncementComposer && (
        <AnnouncementModal
          draft={announcementDraft}
          darkMode={darkMode}
          onChange={setAnnouncementDraft}
          onClose={() => setShowAnnouncementComposer(false)}
          onSubmit={publishAnnouncement}
        />
      )}

      {showResidentLookup && (
        <ResidentLookupModal
          darkMode={darkMode}
          onClose={() => setShowResidentLookup(false)}
        />
      )}

      {selectedResidentId && (
        <ResidentDetailModal
          residentId={selectedResidentId}
          darkMode={darkMode}
          onClose={() => setSelectedResidentId(null)}
        />
      )}
    </div>
  );
}

function NavItem({ icon, label, active, onClick, badge, dark }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 group ${active ? (dark ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'bg-blue-600 text-white shadow-md') : (dark ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900')}`}>
      <div className="flex items-center gap-3">
        <span className={`${active ? 'text-white' : 'opacity-70 group-hover:opacity-100'} transition-opacity`}>{icon}</span>
        <span className="text-xs font-bold">{label}</span>
      </div>
      {Number.isFinite(badge) && badge > 0 ? <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${active ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'}`}>{badge}</span> : null}
    </button>
  );
}

function CommandBtn({ icon, label, desc, onClick, dark }) {
  return (
    <button onClick={onClick} className={`p-4 rounded-2xl flex flex-col gap-3 transition-all hover:scale-[1.03] border ${dark ? 'bg-black/20 border-white/5 hover:border-white/20 hover:bg-white/5' : 'bg-slate-50 border-slate-100 hover:border-blue-200 hover:bg-blue-50'} text-left`}>
      <div className={`p-2 rounded-xl w-fit ${dark ? 'bg-white/10 text-blue-400' : 'bg-white text-blue-600 shadow-sm'}`}>{icon}</div>
      <div>
        <h4 className="font-bold text-sm leading-tight">{label}</h4>
        <p className="text-[10px] opacity-60 mt-0.5">{desc}</p>
      </div>
    </button>
  );
}

function KanbanColumn({ title, count, data, dark, glass, onApprove, onReject, onClose }) {
  return (
    <div className={`flex flex-col rounded-[32px] border overflow-hidden ${glass}`}>
      <div className="p-5 border-b border-inherit flex items-center justify-between bg-black/5">
        <h3 className="text-xs font-black uppercase tracking-widest opacity-80">{title}</h3>
        <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${dark ? 'bg-white/10' : 'bg-slate-200 text-slate-700'}`}>{count}</span>
      </div>
      <div className="flex-1 p-4 space-y-4 min-h-[420px]">
        {data.length === 0 ? (
          <div className={`h-full min-h-[240px] rounded-2xl border border-dashed flex items-center justify-center text-center px-6 ${dark ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-500'}`}>
            <p className="text-sm font-semibold">No violations in this status.</p>
          </div>
        ) : data.map((item) => {
          const isPending = item.status === 'Pending Approval';
          const isAwaiting = item.status === 'Awaiting Payment';
          const isSettled = item.status === 'Closed/Settled';

          return (
            <div key={item.id || item.violation_id} className={`group p-4 rounded-2xl border transition-all cursor-default hover:shadow-lg ${dark ? 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10' : 'bg-white border-slate-200 shadow-sm hover:border-blue-300'}`}>
              <div className="flex justify-between items-start mb-3">
                <span className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest ${urgencyClass(item.urgency)}`}>{item.urgency || item.status || 'Live'}</span>
                <span className="text-[10px] font-mono opacity-50">{item.time || formatDate(item.created_at)}</span>
              </div>
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border ${dark ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-slate-100'}`}>{item.img || '⚠️'}</div>
                <div>
                  <h4 className="font-bold text-sm leading-tight">{item.ViolationType?.type_name || item.type || item.type_name || 'Violation'}</h4>
                  <p className="text-[10px] opacity-60 mt-0.5 flex items-center gap-1"><User size={10} /> {item.Resident?.full_name || item.resident || item.resident_name || 'Resident'}</p>
                  {item.Fine?.amount && (
                    <p className={`text-[10px] font-bold mt-0.5 ${dark ? 'text-amber-400' : 'text-amber-600'}`}>
                      ₱{Number(item.Fine.amount).toLocaleString()} fine
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-inherit flex items-center justify-between">
                <span className="text-[10px] font-bold opacity-70 flex items-center gap-1"><MapPin size={10} /> {item.zone || item.Resident?.address || item.address || 'Barangay'}</span>
                <div className="flex items-center gap-2">
                  {isPending && (
                    <>
                      <button
                        onClick={() => onApprove(item)}
                        className={`text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1 px-2.5 py-1 rounded-lg ${dark ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                      >
                        <Check size={12} /> Approve
                      </button>
                      <button
                        onClick={() => onReject(item)}
                        className={`text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1 px-2.5 py-1 rounded-lg ${dark ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30' : 'bg-rose-50 text-rose-600 hover:bg-rose-100'}`}
                      >
                        <XCircle size={12} /> Reject
                      </button>
                    </>
                  )}
                  {isAwaiting && (
                    <button
                      onClick={() => onClose(item)}
                      className={`text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1 px-2.5 py-1 rounded-lg ${dark ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                    >
                      <CheckCircle2 size={12} /> Close
                    </button>
                  )}
                  {isSettled && (
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <CheckCircle2 size={12} /> Settled
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ResidentLookupModal({ darkMode: dark, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const search = async (term) => {
    if (!term.trim()) { setResults([]); setSearched(false); return; }
    setLoading(true);
    setSearched(true);
    try {
      const { data } = await api.get(`/residents?search=${encodeURIComponent(term.trim())}&limit=20`);
      setResults(Array.isArray(data) ? data : []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => search(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  const overlay = dark ? 'bg-[#0f1117]/90 text-white' : 'bg-slate-900/60';
  const card = dark ? 'bg-[#1a1d26] border border-white/10' : 'bg-white border border-slate-200';
  const inputCls = dark
    ? 'bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-blue-400'
    : 'bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:border-blue-500';
  const rowCls = dark
    ? 'border-b border-white/5 last:border-0 hover:bg-white/5'
    : 'border-b border-slate-100 last:border-0 hover:bg-slate-50';

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center px-4 backdrop-blur-sm ${overlay}`} onClick={onClose}>
      <div className={`w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden ${card}`} onClick={(e) => e.stopPropagation()}>
        <div className={`px-6 pt-6 pb-4 flex items-center justify-between border-b ${dark ? 'border-white/10' : 'border-slate-100'}`}>
          <div>
            <p className={`text-[10px] font-black uppercase tracking-widest ${dark ? 'text-blue-400' : 'text-blue-600'}`}>Resident Registry</p>
            <h3 className="text-xl font-black mt-0.5">Lookup Resident</h3>
          </div>
          <button onClick={onClose} className={`text-xs font-bold px-3 py-1.5 rounded-xl ${dark ? 'bg-white/10 hover:bg-white/20' : 'bg-slate-100 hover:bg-slate-200'}`}>✕ Close</button>
        </div>

        <div className="px-6 py-4">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, phone, email, or address…"
            className={`w-full px-4 py-3 rounded-2xl text-sm font-medium outline-none transition-colors ${inputCls}`}
          />
        </div>

        <div className="overflow-y-auto max-h-[360px] px-6 pb-6">
          {loading && (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`h-14 rounded-2xl animate-pulse ${dark ? 'bg-white/5' : 'bg-slate-100'}`} />
              ))}
            </div>
          )}

          {!loading && searched && results.length === 0 && (
            <div className={`py-10 text-center rounded-2xl ${dark ? 'text-white/40' : 'text-slate-400'}`}>
              <p className="text-2xl mb-2">🔍</p>
              <p className="text-sm font-semibold">No residents found for "{query}"</p>
              <p className="text-xs mt-1 opacity-70">Try a different name, number, or address</p>
            </div>
          )}

          {!loading && results.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className={`text-[10px] font-black uppercase tracking-widest ${dark ? 'text-white/30' : 'text-slate-400'}`}>
                  <th className="text-left pb-2">Name</th>
                  <th className="text-left pb-2">Contact</th>
                  <th className="text-left pb-2">Address</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.resident_id} className={`transition-colors ${rowCls}`}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-xs">{r.full_name}</p>
                      <p className={`text-[10px] ${dark ? 'text-white/40' : 'text-slate-400'}`}>#{r.resident_id}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="text-xs">{r.contact_no || '—'}</p>
                      {r.email && <p className={`text-[10px] ${dark ? 'text-white/40' : 'text-slate-400'}`}>{r.email}</p>}
                    </td>
                    <td className="py-3">
                      <p className={`text-[10px] leading-snug ${dark ? 'text-white/60' : 'text-slate-500'}`}>{r.address || '—'}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {!loading && !searched && (
            <div className={`py-8 text-center ${dark ? 'text-white/30' : 'text-slate-400'}`}>
              <p className="text-3xl mb-2">👥</p>
              <p className="text-sm font-semibold">Type to search residents</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function QuickMetricPanel({ title, subtitle, icon, dark, glass }) {
  return (
    <div className={`p-6 rounded-[32px] border ${glass}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-xl ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>{icon}</div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] opacity-50 font-black">{title}</p>
          <p className="text-sm opacity-70 mt-1">{subtitle}</p>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2 items-end h-24">
        {[32, 44, 60, 42, 76, 52, 68].map((height, index) => (
          <div key={index} className={`rounded-t-lg ${index % 2 === 0 ? 'bg-blue-500/70' : 'bg-emerald-500/70'}`} style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}

function tabIcon(tab) {
  switch (tab) {
    case 'Overview': return <LayoutDashboard size={18} />;
    case 'Violations': return <ShieldAlert size={18} />;
    case 'Blotter Desk': return <ClipboardList size={18} />;
    case 'Alerts': return <Megaphone size={18} />;
    case 'Fines': return <Wallet size={18} />;
    case 'Residents': return <Users size={18} />;
    case 'Profile': return <UserCog size={18} />;
    case 'Reports': return <FileText size={18} />;
    default: return <LayoutDashboard size={18} />;
  }
}

function tabLabel(tab) {
  if (tab === 'Alerts') return 'Alerts & Comms';
  if (tab === 'Fines') return 'Fines & Ledger';
  if (tab === 'Reports') return 'COA Reports';
  if (tab === 'Blotter Desk') return 'Blotter Desk';
  if (tab === 'Residents') return 'Residents';
  if (tab === 'Profile') return 'My Profile';
  return tab;
}

function colorClass(color, darkMode) {
  if (color === 'emerald') return darkMode ? 'text-emerald-400' : 'text-emerald-600';
  if (color === 'rose') return darkMode ? 'text-rose-400' : 'text-rose-600';
  if (color === 'amber') return darkMode ? 'text-amber-400' : 'text-amber-600';
  return darkMode ? 'text-blue-400' : 'text-blue-600';
}

function urgencyClass(urgency) {
  if (urgency === 'High') return 'bg-rose-500/20 text-rose-500 border border-rose-500/30';
  if (urgency === 'Medium') return 'bg-blue-500/20 text-blue-500 border border-blue-500/30';
  if (urgency === 'Low') return 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30';
  return 'bg-white/10 text-white border border-white/20';
}

function formatCurrency(amount) {
  return `₱${Number(amount || 0).toLocaleString()}`;
}

function formatDate(value) {
  if (!value) return 'Live';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function matchesTerm(item, term, scalarKeys = [], nestedKeys = []) {
  const scalar = scalarKeys.map((key) => item?.[key]).filter(Boolean).join(' ').toLowerCase();
  const nested = nestedKeys.map((key) => item?.[key]?.full_name || item?.[key]?.type_name).filter(Boolean).join(' ').toLowerCase();
  return `${scalar} ${nested}`.includes(term);
}

function selectViolations(violations, status) {
  return Array.isArray(violations) ? violations.filter((item) => item.status === status) : [];
}

function ReportCard({ title, desc, icon, dark, glass }) {
  return (
    <button className={`p-6 rounded-[32px] border ${glass} flex flex-col justify-between group hover:scale-[1.02] transition-transform cursor-pointer text-left`}>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${dark ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700'}`}>{icon}</div>
      <div>
        <h3 className="font-bold text-lg leading-tight mb-2">{title}</h3>
        <p className="text-xs opacity-60 leading-relaxed">{desc}</p>
      </div>
      <div className="mt-6 flex justify-end">
        <div className="w-8 h-8 rounded-full border border-inherit flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-all"><Download size={14} /></div>
      </div>
    </button>
  );
}

function AnnouncementModal({ draft, darkMode, onChange, onClose, onSubmit }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative z-10 w-full max-w-2xl rounded-[32px] p-6 border shadow-2xl ${darkMode ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}>
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] opacity-50 font-bold">Broadcast Composer</p>
            <h3 className="text-2xl font-black mt-1">Send an announcement</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><span className="text-xl leading-none">×</span></button>
        </div>
        <div className="grid gap-4">
          <input value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} placeholder="Title" className={`w-full p-4 rounded-2xl text-sm font-bold outline-none ${darkMode ? 'bg-black/20 border border-white/10' : 'bg-slate-100 border border-slate-200'}`} />
          <textarea value={draft.content} onChange={(event) => onChange({ ...draft, content: event.target.value })} placeholder="Message" className={`w-full min-h-40 p-4 rounded-2xl text-sm outline-none resize-none ${darkMode ? 'bg-black/20 border border-white/10' : 'bg-slate-100 border border-slate-200'}`} />
          <div className="flex gap-2 flex-wrap">
            {['High', 'Normal', 'Low'].map((priority) => (
              <button key={priority} onClick={() => onChange({ ...draft, priority })} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border ${draft.priority === priority ? 'bg-blue-600 text-white border-blue-600' : darkMode ? 'bg-white/10 text-white border-white/20' : 'bg-slate-200 text-slate-700 border-slate-300'}`}>{priority}</button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-5 py-3 rounded-2xl border border-slate-400/20 text-sm font-black">Cancel</button>
          <button onClick={onSubmit} className="px-5 py-3 rounded-2xl bg-blue-600 text-white text-sm font-black">Broadcast</button>
        </div>
      </div>
    </div>
  );
}

function LoadingCard({ className }) {
  return <div className={`min-h-40 rounded-[32px] border animate-pulse ${className}`} />;
}