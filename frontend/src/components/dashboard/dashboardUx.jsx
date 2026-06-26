import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Crown, Lock, Moon, Sparkles, SunMedium, X } from 'lucide-react';

const PERMISSIONS = {
  resident: new Set(['read:dashboard', 'read:basic-analytics']),
  tanod: new Set(['read:dashboard', 'read:basic-analytics', 'read:ops', 'manage:announcements', 'manage:profile']),
  captain: new Set(['read:dashboard', 'read:basic-analytics', 'read:ops', 'read:advanced-analytics', 'manage:announcements', 'manage:profile'])
};

const THEME_KEY = 'finetrack:theme';

export function hasPermission(role, permission) {
  return PERMISSIONS[role]?.has(permission) || false;
}

export function PermissionGate({ role, permission, fallback = null, children }) {
  return hasPermission(role, permission) ? children : fallback;
}

export function useThemePreference(scope = 'global') {
  const storageKey = `${THEME_KEY}:${scope}`;
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem(storageKey) || localStorage.getItem(THEME_KEY) || 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    localStorage.setItem(storageKey, theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [storageKey, theme]);

  return {
    theme,
    setTheme,
    toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  };
}

export function ThemeToggle({ theme, onToggle, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-all ${
        theme === 'dark'
          ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      } ${className}`}
      aria-label="Toggle dark mode"
    >
      {theme === 'dark' ? <SunMedium size={14} /> : <Moon size={14} />}
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  );
}

export function SmartNotification({ title, message, cta, gradient = 'from-slate-900 to-slate-700', icon, onDismiss, onCta }) {
  return (
    <div className={`animate-slide-in rounded-2xl bg-gradient-to-r ${gradient} p-[1px] shadow-2xl shadow-slate-900/20`}>
      <div className="rounded-[15px] bg-white/95 p-4 backdrop-blur-sm dark:bg-slate-900/95">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-xl bg-slate-900 px-2 py-2 text-white dark:bg-slate-100 dark:text-slate-900">
            {icon || <Sparkles size={16} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">{title}</p>
                {message && <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{message}</p>}
              </div>
              <button type="button" onClick={onDismiss} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">
                <X size={14} />
              </button>
            </div>
            {cta && (
              <button
                type="button"
                onClick={onCta}
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2 text-[11px] font-black uppercase tracking-[0.18em] text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {cta}
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function UpgradeTeaser({ title = 'Unlock advanced controls', message = 'Permissions are limited for this role. Upgrade or switch to a higher clearance to enable analytics and bulk actions.' }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-5 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
        <Lock size={12} /> Restricted
      </div>
      <div className="mt-3 flex items-start gap-3">
        <div className="rounded-2xl bg-slate-900 p-2 text-white dark:bg-slate-100 dark:text-slate-900">
          <Crown size={16} />
        </div>
        <div>
          <p className="font-bold">{title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>
        </div>
      </div>
    </div>
  );
}

export function useRoleOnboarding(role) {
  const storageKey = `onboarding:${role}:completed`;
  const [open, setOpen] = useState(false);
  const [completed, setCompleted] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(storageKey) === 'true';
  });

  useEffect(() => {
    if (!completed) {
      const timer = window.setTimeout(() => setOpen(true), 500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [completed]);

  const skipForNow = () => {
    localStorage.setItem(storageKey, 'true');
    setCompleted(true);
    setOpen(false);
  };

  const completeOnboarding = () => {
    localStorage.setItem(storageKey, 'true');
    setCompleted(true);
    setOpen(false);
  };

  return { open, setOpen, completed, skipForNow, completeOnboarding };
}

export function OnboardingModal({ role, open, onClose, onSkip, onComplete }) {
  const steps = useMemo(() => {
    if (role === 'resident') {
      return [
        { title: 'Confirm your identity', text: 'Check your resident name, contact, and address.' },
        { title: 'Set your preferences', text: 'Choose booking, documents, and alert defaults.' },
        { title: 'Finish setup', text: 'Use Skip for now if you want to continue later.' }
      ];
    }

    if (role === 'captain') {
      return [
        { title: 'Verify command access', text: 'Review your captain profile and assigned zone.' },
        { title: 'Set alert thresholds', text: 'Pick which incidents should trigger priority notices.' },
        { title: 'Complete briefing setup', text: 'You can skip and return to finish later.' }
      ];
    }

    return [
      { title: 'Confirm shift profile', text: 'Review name, badge, and contact details.' },
      { title: 'Set patrol alerts', text: 'Choose booking, incident, and announcement notifications.' },
      { title: 'Finish briefing setup', text: 'Skip for now if you want to finish on the next login.' }
    ];
  }, [role]);

  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-[32px] bg-white p-6 shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Onboarding</p>
            <h3 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Personalized dashboard setup</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 flex gap-2">
          {steps.map((_, index) => (
            <span key={index} className={`h-2 flex-1 rounded-full ${index <= stepIndex ? 'bg-slate-900 dark:bg-slate-100' : 'bg-slate-200 dark:bg-slate-700'}`} />
          ))}
        </div>

        <div className="mt-6 rounded-[28px] bg-slate-50 p-5 dark:bg-slate-800">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Step {stepIndex + 1} of {steps.length}</p>
          <h4 className="mt-2 text-xl font-black text-slate-900 dark:text-white">{steps[stepIndex].title}</h4>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{steps[stepIndex].text}</p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" onClick={onSkip} className="text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">
            Skip for now
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            >
              Back
            </button>
            {stepIndex < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((current) => Math.min(steps.length - 1, current + 1))}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-black text-white dark:bg-slate-100 dark:text-slate-900"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={onComplete}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-black text-white"
              >
                <CheckCircle2 size={16} /> Complete setup
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}