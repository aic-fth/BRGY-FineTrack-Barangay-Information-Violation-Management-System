import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  ShieldCheckIcon,
  BellAlertIcon,
  ClockIcon,
  ClipboardDocumentListIcon,
  UserCircleIcon,
  Squares2X2Icon,
  ChartBarSquareIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  PlusCircleIcon,
  MegaphoneIcon,
  HomeModernIcon
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import api from '../utils/api';

const navItemsByRole = {
  captain: [
    { section: 'Home', name: 'Dashboard Overview (Admin)', href: 'overview-admin', icon: Squares2X2Icon },
    { section: 'Residents', name: 'Resident Analytics / Reports', href: 'resident-analytics', icon: UserCircleIcon },
    { section: 'Blotter', name: 'Monthly Crime Trends', href: 'blotter-trends', icon: ChartBarSquareIcon },
    { section: 'Certificates', name: 'Revenue/Issuance Stats', href: 'certificate-stats', icon: DocumentTextIcon },
    { section: 'Security', name: 'Access Control / Logs', href: 'security-admin', icon: ShieldCheckIcon },
    { section: 'Settings', name: 'System Configuration', href: 'settings-admin', icon: ClipboardDocumentListIcon }
  ],
  tanod: [
    { section: 'Home', name: 'Dashboard Overview (Ops)', href: 'overview-ops', icon: MegaphoneIcon },
    { section: 'Residents', name: 'Resident Registry & Profiling', href: 'resident-registry', icon: UserCircleIcon },
    { section: 'Blotter', name: 'Log New Blotter / Cases', href: 'blotter-log', icon: PlusCircleIcon },
    { section: 'Certificates', name: 'Print & Manage Requests', href: 'certificate-manage', icon: DocumentTextIcon },
    { section: 'Security', name: 'Patrol Logs', href: 'patrol-logs', icon: ShieldCheckIcon },
    { section: 'Settings', name: 'Profile Settings', href: 'settings-profile', icon: ClipboardDocumentListIcon }
  ],
  resident: [
    { section: 'Home', name: 'My Dashboard', href: 'my-dashboard', icon: UserCircleIcon },
    { section: 'Residents', name: 'Update My Profile', href: 'my-profile', icon: UserCircleIcon },
    { section: 'Blotter', name: 'My Records / History', href: 'my-records', icon: ClipboardDocumentListIcon },
    { section: 'Certificates', name: 'Request Certificate', href: 'certificate-request', icon: DocumentTextIcon },
    { section: 'Security', name: 'Emergency Contacts', href: 'emergency-contacts', icon: ShieldCheckIcon },
    { section: 'Settings', name: 'Account Settings', href: 'account-settings', icon: CurrencyDollarIcon }
  ]
};

const roleMeta = {
  captain: {
    label: 'Barangay Captain',
    accent: 'from-rose-50 to-amber-50',
    badge: 'from-rose-500 to-amber-500',
    navActive: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100 shadow-[0_8px_20px_-14px_rgba(244,63,94,0.55)]',
    navIcon: 'text-rose-600',
    navSection: 'text-rose-500',
    navLabel: 'text-rose-700'
  },
  tanod: {
    label: 'Barangay Tanod',
    accent: 'from-emerald-50 to-lime-50',
    badge: 'from-emerald-500 to-lime-500',
    navActive: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 shadow-[0_8px_20px_-14px_rgba(16,185,129,0.55)]',
    navIcon: 'text-emerald-600',
    navSection: 'text-emerald-500',
    navLabel: 'text-emerald-700'
  },
  resident: {
    label: 'Resident',
    accent: 'from-sky-50 to-cyan-50',
    badge: 'from-sky-500 to-cyan-500',
    navActive: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100 shadow-[0_8px_20px_-14px_rgba(14,165,233,0.65)]',
    navIcon: 'text-cyan-600',
    navSection: 'text-cyan-500',
    navLabel: 'text-cyan-700'
  }
};

const overviewGuideByRole = {
  captain: {
    tl: [
      { title: 'Dashboard Overview', description: 'Main view ng approvals, revenue, at pending cases.', icon: Squares2X2Icon },
      { title: 'Resident Analytics / Reports', description: 'Dito mo makikita ang trends at reports ng residents.', icon: UserCircleIcon },
      { title: 'Access Control / Logs', description: 'Dito mo chine-check ang security actions at audit history.', icon: ShieldCheckIcon }
    ],
    en: [
      { title: 'Dashboard Overview', description: 'Main view of approvals, revenue, and pending cases.', icon: Squares2X2Icon },
      { title: 'Resident Analytics / Reports', description: 'See trends and reports about residents here.', icon: UserCircleIcon },
      { title: 'Access Control / Logs', description: 'Check security actions and audit history here.', icon: ShieldCheckIcon }
    ]
  },
  tanod: {
    tl: [
      { title: 'Dashboard Overview (Ops)', description: 'Quick status board para sa field at processing tasks.', icon: MegaphoneIcon },
      { title: 'Resident Registry & Profiling', description: 'Hanapin ang residents at i-check ang profile info.', icon: UserCircleIcon },
      { title: 'Log New Blotter / Cases', description: 'Mag-record ng incident at i-update ang case progress.', icon: PlusCircleIcon }
    ],
    en: [
      { title: 'Dashboard Overview (Ops)', description: 'Quick status board for field and processing tasks.', icon: MegaphoneIcon },
      { title: 'Resident Registry & Profiling', description: 'Find residents and check their profile information.', icon: UserCircleIcon },
      { title: 'Log New Blotter / Cases', description: 'Record incidents and update case progress.', icon: PlusCircleIcon }
    ]
  },
  resident: {
    tl: [
      { title: 'My Dashboard', description: 'Ito ang main summary ng account mo, records, at current status.', icon: Squares2X2Icon },
      { title: 'Request Certificate', description: 'Dito ka magre-request ng barangay documents at magta-track ng status.', icon: DocumentTextIcon },
      { title: 'Emergency Contacts', description: 'Dito makikita ang alerts at important contact references.', icon: BellAlertIcon },
      { title: 'Account Settings', description: 'Dito mo maa-update ang profile at account details mo.', icon: UserCircleIcon }
    ],
    en: [
      { title: 'My Dashboard', description: 'Main summary of your account, records, and current status.', icon: Squares2X2Icon },
      { title: 'Request Certificate', description: 'Request barangay documents and track their status here.', icon: DocumentTextIcon },
      { title: 'Emergency Contacts', description: 'View alerts and important contact references here.', icon: BellAlertIcon },
      { title: 'Account Settings', description: 'Update your profile and account details here.', icon: UserCircleIcon }
    ]
  }
};

const residentGuideSteps = {
  tl: [
    { title: '1. Open Request Certificate', description: 'Pindutin ang Request Certificate para lumabas ang request form.', icon: DocumentTextIcon },
    { title: '2. Fill out the form', description: 'Ilagay ang kailangan na details, then i-check bago i-submit.', icon: ClipboardDocumentListIcon },
    { title: '3. Submit and wait for status', description: 'Pag na-submit na, dito mo makikita kung pending, processing, o completed.', icon: ClockIcon },
    { title: '4. Check alerts and profile', description: 'Balikan ang Emergency Contacts at Account Settings para sa updates.', icon: BellAlertIcon }
  ],
  en: [
    { title: '1. Open Request Certificate', description: 'Click on Request Certificate to open the request form.', icon: DocumentTextIcon },
    { title: '2. Fill out the form', description: 'Enter required details and review before submitting.', icon: ClipboardDocumentListIcon },
    { title: '3. Submit and wait for status', description: 'After submission, you can see if it\'s pending, processing, or completed.', icon: ClockIcon },
    { title: '4. Check alerts and profile', description: 'Go back to Emergency Contacts and Account Settings for updates.', icon: BellAlertIcon }
  ]
};

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Layout({ user, children, updateUser }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [overviewGuideOpen, setOverviewGuideOpen] = useState(false);
  const overviewGuideKey = `dashboard:overviewGuideDismissed:${user.role}`;
  const overviewGuideSeenKey = `dashboard:overviewGuideSeen:${user.role}`;
  const [overviewGuideDisabled, setOverviewGuideDisabled] = useState(() => localStorage.getItem(overviewGuideKey) === '1');
  const popupLanguageKey = `dashboard:popupLanguage:${user.role}`;
  const [popupLanguage, setPopupLanguage] = useState(() => localStorage.getItem(popupLanguageKey) || 'tl');
  const items = navItemsByRole[user.role] || [];
  const meta = roleMeta[user.role] || roleMeta.resident;
  const defaultSectionHref = items[0]?.href || 'overview';
  const location = useLocation();
  const navigate = useNavigate();
  const displayName = user.full_name || user.username || 'Authorized User';
  const secondaryIdentity = user.full_name ? (user.username || '') : '';
  const activeSection = new URLSearchParams(location.search).get('view') || location.hash.replace('#', '');
  const activeHref = items.find((item) => item.href === activeSection)?.href || defaultSectionHref;
  const initials = getInitials(displayName);
  const savedViewKey = `dashboard:lastView:${user.role}`;
  const guideItems = overviewGuideByRole[user.role]?.[popupLanguage] || [];

  useEffect(() => {
    setOverviewGuideDisabled(localStorage.getItem(overviewGuideKey) === '1');
  }, [overviewGuideKey]);

  useEffect(() => {
    if (location.pathname !== '/dashboard') return;
    if (localStorage.getItem(overviewGuideKey) === '1') return;
    if (localStorage.getItem(overviewGuideSeenKey) === '1') return;

    const timer = window.setTimeout(() => {
      setOverviewGuideOpen(true);
      localStorage.setItem(overviewGuideSeenKey, '1');
    }, 500);

    return () => window.clearTimeout(timer);
  }, [location.pathname, overviewGuideKey, overviewGuideSeenKey]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Best-effort server-side logout audit.
    } finally {
      updateUser(null);
    }
  };

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.search, location.hash]);

  useEffect(() => {
    const currentView = new URLSearchParams(location.search).get('view');
    if (location.pathname !== '/dashboard' || currentView) return;

    const savedView = localStorage.getItem(savedViewKey);
    const validSavedView = items.find((item) => item.href === savedView)?.href;
    if (validSavedView) {
      navigate({ pathname: '/dashboard', search: `?view=${validSavedView}` }, { replace: true });
    }
  }, [location.pathname, location.search, items, savedViewKey, navigate]);

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute top-0 right-0 h-72 w-72 rounded-full bg-cyan-50 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-slate-100 blur-3xl" />
      </div>
      <div className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-200/80 bg-white/90 backdrop-blur-sm transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-200 ease-in-out`}>
        <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-slate-400">BRGY-FINETRACK</p>
            <h1 className="mt-2 text-lg font-semibold text-slate-900">Barangay Operations Portal</h1>
            <p className="mt-1 text-xs text-slate-500">Secure records and request processing</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_10px_24px_-18px_rgba(15,23,42,0.45)]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Access Tier</p>
            <div className="mt-2 flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${meta.badge}`} />
              <p className="text-base font-semibold text-slate-800">{meta.label}</p>
            </div>
            <p className="mt-2 text-base font-semibold leading-tight text-slate-900">{displayName}</p>
            {secondaryIdentity && <p className="mt-1 text-xs text-slate-500">{secondaryIdentity}</p>}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
          {items.map((item) => (
            <motion.a
              whileHover={{ x: 4 }}
              key={item.section + item.name}
              href={`/dashboard?view=${item.href}`}
              onClick={(event) => {
                event.preventDefault();
                setSidebarOpen(false);
                localStorage.setItem(savedViewKey, item.href);
                navigate({ pathname: '/dashboard', search: `?view=${item.href}` });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                activeHref === item.href
                  ? meta.navActive
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <item.icon className={`h-5 w-5 ${activeHref === item.href ? meta.navIcon : ''}`} />
              <span>
                <span className={`block text-[10px] uppercase tracking-[0.15em] ${activeHref === item.href ? meta.navSection : 'text-slate-400'}`}>{item.section}</span>
                <span className={`block text-sm ${activeHref === item.href ? meta.navLabel : 'text-slate-700'}`}>{item.name}</span>
              </span>
            </motion.a>
          ))}
        </nav>

        <div className="mt-auto border-t border-slate-200 px-4 py-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Logout
          </button>
        </div>
        </div>
      </div>

      <div className="relative lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/70 backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3 sm:px-8">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden">
                <Bars3Icon className="h-6 w-6 text-slate-700" />
              </button>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Barangay Management System</p>
                <h2 className="text-[1.75rem] font-semibold leading-none text-slate-900">Operations Dashboard</h2>
              </div>
            </div>
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen((value) => !value)}
                className="flex items-center gap-3 rounded-full border border-slate-200 bg-white/90 px-2 py-1.5 text-sm font-medium text-slate-600 shadow-sm"
              >
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r text-xs font-bold text-white ${meta.badge}`}>
                  {initials}
                </span>
                <span className="hidden max-w-[190px] truncate md:inline">{displayName}</span>
                <span className="hidden text-slate-400 md:inline">|</span>
                <span>{meta.label}</span>
                <ChevronDownIcon className="h-4 w-4 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.8)]">
                  <div className="mb-3 border-b border-slate-100 pb-3">
                    <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                    {secondaryIdentity && <p className="text-xs text-slate-500">{secondaryIdentity}</p>}
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      <ShieldCheckIcon className="h-3.5 w-3.5" />
                      {meta.label}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate({ pathname: '/dashboard', search: `?view=${user.role === 'resident' ? 'my-profile' : user.role === 'tanod' ? 'settings-profile' : 'settings-admin'}` });
                      }}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View Profile
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full rounded-lg border border-rose-200 px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 pb-12 pt-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-6 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_14px_36px_-28px_rgba(15,23,42,0.35)]"
          >
<div className="flex items-center gap-3">
              <HomeModernIcon className="h-6 w-6 text-slate-500" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Barangay Operations Hub</p>
                <p className="text-xs text-slate-500">Request processing, records, and status tracking.</p>
              </div>
            </div>
            {/* Quick Access Links for New Pages */}
            {(user.role === 'captain' || user.role === 'tanod') && (
              <a
                href="/operations"
                className="ml-auto rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700 transition-colors"
              >
                Operations Center
              </a>
            )}
            {user.role === 'resident' && (
              <a
                href="/my-records"
                className="ml-auto rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700 transition-colors"
              >
                My Records
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                if (overviewGuideDisabled) {
                  localStorage.setItem(savedViewKey, defaultSectionHref);
                  navigate({ pathname: '/dashboard', search: `?view=${defaultSectionHref}` });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                setOverviewGuideOpen(true);
              }}
              className="hidden rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 sm:inline-block"
            >
              Jump to Overview
            </button>
          </motion.div>

          {children}
        </main>
      </div>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-slate-900/20 lg:hidden" />}

      {overviewGuideOpen && (
        <>
          <div className="fixed inset-0 z-[70] bg-slate-900/40" onClick={() => setOverviewGuideOpen(false)} />
          <div className="fixed inset-0 z-[71] flex items-center justify-center p-4">
            <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.8)]">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {popupLanguage === 'en' ? 'Overview Quick Guide' : 'Quick Guide Overview'}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {popupLanguage === 'en' 
                      ? `Here's how to use the main functions for ${meta.label}.`
                      : `Ito ang gamit ng main functions para sa ${meta.label}.`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const newLang = popupLanguage === 'en' ? 'tl' : 'en';
                      setPopupLanguage(newLang);
                      localStorage.setItem(popupLanguageKey, newLang);
                    }}
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      popupLanguage === 'en'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {popupLanguage === 'en' ? 'EN' : 'TL'} / {popupLanguage === 'en' ? 'TL' : 'EN'}
                  </button>
                  <button
                    onClick={() => setOverviewGuideOpen(false)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    aria-label="Close overview guide"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {user.role === 'resident' && (
                  <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600">
                      {popupLanguage === 'en' ? 'Resident Step-by-Step Flow' : 'Hakbang-hakbang na Flow ng Resident'}
                    </p>
                    <div className="mt-3 space-y-3">
                      {residentGuideSteps[popupLanguage].map((step) => (
                        <div key={step.title} className="flex gap-3 rounded-xl bg-white/90 px-3 py-3 shadow-sm">
                          <span className="mt-0.5 inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-sky-100 text-sky-700">
                            <step.icon className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                            <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {guideItems.map((item) => (
                  <div key={item.title} className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <span className="mt-0.5 inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <label className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={overviewGuideDisabled}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setOverviewGuideDisabled(checked);
                    if (checked) {
                      localStorage.setItem(overviewGuideKey, '1');
                      localStorage.removeItem(overviewGuideSeenKey);
                    } else {
                      localStorage.removeItem(overviewGuideKey);
                    }
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                />
                <span>
                  {popupLanguage === 'en'
                    ? `Don't show again for ${meta.label}`
                    : `Huwag nang ipakita ulit para sa ${meta.label}`}
                </span>
              </label>

              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button
                  onClick={() => setOverviewGuideOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {popupLanguage === 'en' ? 'Close' : 'Isara'}
                </button>
                <button
                  onClick={() => {
                    if (overviewGuideDisabled) {
                      localStorage.setItem(overviewGuideKey, '1');
                    }
                    localStorage.setItem(savedViewKey, defaultSectionHref);
                    setOverviewGuideOpen(false);
                    navigate({ pathname: '/dashboard', search: `?view=${defaultSectionHref}` });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  {popupLanguage === 'en' ? 'Go to Overview' : 'Pumunta sa Overview'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

