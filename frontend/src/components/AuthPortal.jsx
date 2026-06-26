import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  ArrowRight, 
  Mail, 
  Phone, 
  MapPin, 
  Eye, 
  EyeOff,
  Fingerprint,
  ChevronLeft,
  CheckCircle2,
  Zap,
  Smartphone,
  Clock3,
  FileCheck2,
  RadioTower,
  Siren,
  UsersRound
} from 'lucide-react';
import api from '../utils/api';

const AuthPortal = ({ initialView = 'login', updateUser }) => {
  const [view, setView] = useState(initialView);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loginData, setLoginData] = useState({ contact: '', password: '' });
  const [registerData, setRegisterData] = useState({
    full_name: '',
    address: '',
    contact_no: '',
    email: '',
    password: ''
  });
  const navigate = useNavigate();

  // Transition variants for switching between Login/Register
  const pageVariants = {
    initial: { opacity: 0, x: 20 },
    enter: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.3 } }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginData.contact.trim() || !loginData.password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', {
        contact_no: loginData.contact,
        password: loginData.password
      });
      if (updateUser) {
        updateUser(response.data);
      } else {
        const role = response.data?.user?.role;
        const redirectPath = role === 'resident' ? '/my-records'
          : role === 'tanod' ? '/staff-dashboard'
          : role === 'captain' ? '/captain-dashboard'
          : '/dashboard';
        navigate(redirectPath);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!registerData.full_name.trim() || !registerData.address.trim() || !registerData.contact_no.trim() || !registerData.password.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/register', {
        full_name: registerData.full_name,
        address: registerData.address,
        contact_no: registerData.contact_no,
        email: registerData.email,
        password: registerData.password
      });

      // Auto-login after successful registration
      try {
        const loginRes = await api.post('/auth/login', {
          contact_no: registerData.contact_no,
          password: registerData.password
        });
        if (updateUser) {
          updateUser(loginRes.data);
          return;
        } else {
          const role = loginRes.data?.user?.role;
          const redirectPath = role === 'resident' ? '/my-records'
            : role === 'tanod' ? '/staff-dashboard'
            : role === 'captain' ? '/captain-dashboard'
            : '/dashboard';
          navigate(redirectPath);
          return;
        }
      } catch {
        // Auto-login failed — fall through to manual login
      }

      setError('');
      setSuccessMessage('Registration successful! Please log in with your mobile number.');
      setView('login');
      setLoginData({ contact: registerData.contact_no, password: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-3 sm:p-4 md:p-8 font-sans">
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-80">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:44px_44px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.95),_rgba(248,250,252,0.75)_45%,_rgba(241,245,249,0.92))]" />
      </div>

      <div className="relative w-full max-w-6xl flex flex-col lg:flex-row bg-white rounded-[28px] md:rounded-[32px] shadow-[0_32px_64px_-16px_rgba(15,23,42,0.14)] border border-slate-200 overflow-hidden min-h-[680px]">
        
        {/* Left Side: Informational Branding */}
        <div className="w-full lg:w-[44%] bg-slate-950 text-white p-6 sm:p-8 md:p-12 flex flex-col justify-between border-r border-slate-900">
          <div>
            <div className="flex items-center justify-between gap-4 mb-10 md:mb-14">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white flex items-center justify-center rounded-xl">
                  <ShieldCheck className="text-slate-950 w-6 h-6" />
                </div>
                <span className="text-xl font-black tracking-tighter uppercase text-white">FineTrack</span>
              </div>
              <button
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-white/10 text-xs sm:text-sm font-bold uppercase tracking-widest text-slate-200 hover:bg-white hover:text-slate-950 transition-all duration-200 active:scale-95 group"
              >
                <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                Back
              </button>
            </div>

            <AnimatePresence mode="wait">
              {view === 'login' ? (
                <motion.div 
                  key="login-info"
                  initial="initial" animate="enter" exit="exit" variants={pageVariants}
                >
                  <div className="inline-flex items-center gap-2 bg-cyan-50 border border-cyan-100 px-3 py-1 rounded-full mb-6">
                    <Fingerprint className="w-3.5 h-3.5 text-cyan-600" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-600">Secure Authentication</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white mb-5 leading-tight">
                    Barangay records, fines, and reports in one secure portal.
                  </h1>
                  <p className="text-slate-300 font-medium leading-relaxed mb-8 max-w-md">
                    Sign in with your registered contact number to reach the right dashboard for residents, tanods, and barangay leadership.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InfoBadge label="Access" value="Role-based" icon={<UsersRound className="w-3.5 h-3.5"/>} />
                    <InfoBadge label="Security" value="JWT session" icon={<Lock className="w-3.5 h-3.5"/>} />
                    <InfoBadge label="Records" value="Fines ledger" icon={<FileCheck2 className="w-3.5 h-3.5"/>} />
                    <InfoBadge label="Alerts" value="Live updates" icon={<RadioTower className="w-3.5 h-3.5"/>} />
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="reg-info"
                  initial="initial" animate="enter" exit="exit" variants={pageVariants}
                >
                  <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full mb-6">
                    <Zap className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Verified Onboarding</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white mb-6 leading-tight">
                    Create <br/><span className="text-emerald-400">Resident Account.</span>
                  </h1>
                  <p className="text-slate-300 font-medium leading-relaxed mb-10">
                    Register with your official contact details to access document requests and community records.
                  </p>

                  <div className="space-y-4">
                    <StepItem num="01" title="Identity details" desc="Provide your legal name and current address." />
                    <StepItem num="02" title="Contact Verification" desc="Use an active mobile number for security codes." />
                    <StepItem num="03" title="Service access" desc="Track records in real-time after login." />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="pt-10 md:pt-12">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-3 text-slate-200">
                <Clock3 className="w-5 h-5 text-amber-300" />
                <div>
                  <p className="text-sm font-bold">Barangay services stay accessible</p>
                  <p className="text-xs text-slate-400 mt-0.5">Payments, reports, IDs, and records sync after login.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Action Forms */}
        <div className="w-full lg:w-[56%] p-5 sm:p-8 md:p-12 lg:p-16 flex flex-col justify-center bg-white">
          <AnimatePresence mode="wait">
            {view === 'login' ? (
              <motion.div 
                key="login-form"
                initial="initial" animate="enter" exit="exit" variants={pageVariants}
                className="w-full max-w-md mx-auto"
              >
                <div className="mb-8 text-center lg:text-left">
                  <div className="inline-flex w-14 h-14 bg-slate-900 rounded-2xl items-center justify-center mb-6 shadow-lg shadow-slate-200">
                    <Smartphone className="text-white w-7 h-7" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">Sign in to FineTrack</h2>
                  <p className="text-sm text-slate-500 font-medium">Use your registered mobile number and password.</p>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <RoleChip icon={<User className="w-3.5 h-3.5" />} label="Resident" />
                    <RoleChip icon={<Siren className="w-3.5 h-3.5" />} label="Tanod" />
                    <RoleChip icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Captain" />
                  </div>
                </div>

                {successMessage && (
                  <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 font-medium">
                    ✓ {successMessage}
                  </div>
                )}

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
                    {error}
                  </div>
                )}

                <form className="space-y-6" onSubmit={handleLoginSubmit}>
                  <InputField 
                    label="Mobile Number" 
                    placeholder="e.g. 09123456789" 
                    icon={<Smartphone className="w-4 h-4"/>}
                    autoComplete="username"
                    value={loginData.contact}
                    onChange={(e) => setLoginData({ ...loginData, contact: e.target.value })}
                  />
                  <div className="relative">
                    <InputField 
                      label="Password" 
                      placeholder="Enter password" 
                      type={showPassword ? "text" : "password"} 
                      icon={<Lock className="w-4 h-4"/>}
                      autoComplete="current-password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 bottom-4 text-slate-400 hover:text-cyan-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs font-bold uppercase tracking-widest pt-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" className="w-4 h-4 rounded border-slate-200 text-cyan-600 focus:ring-cyan-500" />
                      <span className="text-slate-500 group-hover:text-slate-900 transition-colors">Remember me</span>
                    </label>
                    <button type="button" className="text-left sm:text-right text-slate-600 hover:text-cyan-700">Forgot password?</button>
                  </div>

                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-slate-900 hover:bg-cyan-700 disabled:bg-slate-400 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-slate-200 transition-all active:scale-[0.98]"
                  >
                    {loading ? 'Logging in...' : 'Portal Login'}
                  </button>
                </form>

                <div className="mt-10 pt-10 border-t border-slate-100 text-center">
                  <p className="text-sm text-slate-400 font-medium mb-4">New resident?</p>
                  <button 
                    onClick={() => navigate('/register')}
                    className="text-sm font-black text-cyan-600 uppercase tracking-widest hover:text-slate-900 transition-colors flex items-center justify-center gap-2 mx-auto"
                  >
                    Register here <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="register-form"
                initial="initial" animate="enter" exit="exit" variants={pageVariants}
                className="w-full max-w-lg mx-auto"
              >
                <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-center gap-6">
                  <div className="inline-flex w-14 h-14 bg-emerald-50 rounded-2xl items-center justify-center shrink-0">
                    <User className="text-emerald-600 w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Resident Registration</h2>
                    <p className="text-sm text-slate-400 font-medium">Verify your identity to access digital services.</p>
                  </div>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
                    {error}
                  </div>
                )}

                <form className="grid grid-cols-1 md:grid-cols-2 gap-6" onSubmit={handleRegisterSubmit}>
                  <div className="md:col-span-2">
                    <InputField 
                      label="Full Name" 
                      placeholder="Juan Dela Cruz" 
                      icon={<User className="w-4 h-4"/>}
                      value={registerData.full_name}
                      onChange={(e) => setRegisterData({ ...registerData, full_name: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <InputField 
                      label="Complete Address" 
                      placeholder="Blk/Lot, Purok, Barangay" 
                      icon={<MapPin className="w-4 h-4"/>}
                      value={registerData.address}
                      onChange={(e) => setRegisterData({ ...registerData, address: e.target.value })}
                    />
                  </div>
                  <InputField 
                    label="Mobile Number" 
                    placeholder="09XXXXXXXXX" 
                    icon={<Smartphone className="w-4 h-4"/>}
                    value={registerData.contact_no}
                    onChange={(e) => setRegisterData({ ...registerData, contact_no: e.target.value })}
                  />
                  <InputField 
                    label="Email Address (Optional)" 
                    placeholder="juan@example.com" 
                    icon={<Mail className="w-4 h-4"/>}
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  />
                  
                  <div className="md:col-span-2">
                    <div className="relative">
                      <InputField 
                        label="Set Account Password" 
                        type={showRegisterPassword ? "text" : "password"}
                        placeholder="Minimum 8 characters" 
                        icon={<Lock className="w-4 h-4"/>}
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                      />
                      <button 
                        type="button"
                        onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                        className="absolute right-4 bottom-4 text-slate-400 hover:text-emerald-600 transition-colors"
                      >
                        {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-2 pt-4">
                    <button 
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 bg-emerald-600 hover:bg-slate-900 disabled:bg-slate-400 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-emerald-100 transition-all active:scale-[0.98]"
                    >
                      {loading ? 'Registering...' : 'Complete Registration'}
                    </button>
                    
                    <button 
                      type="button"
                      onClick={() => navigate('/login')}
                      className="w-full mt-6 px-6 py-3 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white text-sm font-bold uppercase tracking-[0.1em] text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all duration-200 active:scale-95 group"
                    >
                      <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Login
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// Sub-components
const InfoBadge = ({ label, value, icon }) => (
  <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-4 rounded-2xl shadow-sm">
    <p className="text-[9px] font-black tracking-widest text-slate-400 mb-1 uppercase">{label}</p>
    <div className="flex items-center gap-2">
      {icon && <span className="text-cyan-300">{icon}</span>}
      <p className="text-sm font-bold text-white">{value}</p>
    </div>
  </div>
);

const RoleChip = ({ icon, label }) => (
  <div className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-[11px] font-bold text-slate-600">
    <span className="text-slate-500">{icon}</span>
    <span className="truncate">{label}</span>
  </div>
);

const StepItem = ({ num, title, desc }) => (
  <div className="flex gap-4 group">
    <div className="text-lg font-black text-emerald-300/40 group-hover:text-emerald-300 transition-colors duration-300">{num}</div>
    <div>
      <h4 className="text-sm font-black text-white uppercase tracking-tight mb-1">{title}</h4>
      <p className="text-xs text-slate-400 font-medium leading-relaxed">{desc}</p>
    </div>
  </div>
);

const InputField = ({ label, icon, ...props }) => (
  <div className="space-y-2 group">
    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-focus-within:text-cyan-600 transition-colors">
      {label}
    </label>
    <div className="relative">
      {icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-cyan-600 transition-colors">
          {icon}
        </div>
      )}
      <input 
        className={`w-full bg-slate-50 border border-slate-100 rounded-xl py-3.5 ${icon ? 'pl-11' : 'px-4'} pr-4 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 focus:bg-white transition-all`}
        {...props}
      />
    </div>
  </div>
);

export default AuthPortal;
