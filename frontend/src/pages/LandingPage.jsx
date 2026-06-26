import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  Play,
  UserPlus,
  Search,
  CheckCircle,
  FileText,
  Gavel,
  BarChart3,
  Menu,
  X,
  ChevronRight,
  Settings,
  UserCircle,
  Lock,
  Zap,
  Bell,
  Sparkles,
  Clock,
  Shield,
  Rocket,
  Sun,
  Moon,
  Award,
  TrendingUp,
  GitBranch,
  Eye,
  Users,
  Smartphone,
  LogIn,
  ChevronDown
} from 'lucide-react';
import { DashboardMockup } from '../components/DashboardMockup';
import { EnhancedStatsCounter } from '../components/EnhancedStatsCounter';

// Animation Variants for consistency
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' } }
};

const fadeInDown = {
  hidden: { opacity: 0, y: -30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15
    }
  }
};

const floatingAnimation = {
  animate: {
    y: [0, -20, 0],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: 'easeInOut'
    }
  }
};

const scaleOnHover = {
  whileHover: { scale: 1.05, transition: { duration: 0.3 } }
};

const pulseGlow = {
  animate: {
    boxShadow: [
      '0 0 20px rgba(0, 210, 255, 0.2)',
      '0 0 40px rgba(0, 210, 255, 0.4)',
      '0 0 20px rgba(0, 210, 255, 0.2)'
    ],
    transition: { duration: 3, repeat: Infinity }
  }
};

const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState('resident');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [darkMode, setDarkMode] = useState(false);

  // Initialize dark mode from localStorage
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode);
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      
      // Detect active section based on scroll position
      const sections = ['home', 'about', 'how-it-works', 'services'];
      const current = sections.find((section) => {
        const element = document.getElementById(section);
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        return rect.top <= 150 && rect.bottom >= 150;
      });
      
      if (current) {
        setActiveSection(current);
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className={`min-h-screen font-sans transition-colors ${
      darkMode 
        ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 selection:bg-cyan-600 selection:text-slate-900' 
        : 'bg-white text-slate-900 bg-hero-gradient selection:bg-cyan-100 selection:text-cyan-900'
    }`}>
      {/* Navigation */}
      <nav className={`fixed top-0 z-50 w-full transition-all duration-500 ${
        scrolled 
          ? `${darkMode ? 'bg-slate-800/80 border-cyan-400/30 shadow-cyan-400/20' : 'bg-white/80 border-cyan-200/30 shadow-cyan-200/20'} border-b shadow-2xl backdrop-blur-2xl` 
          : 'bg-transparent'
      } py-3 sm:py-4`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="rounded-xl bg-gradient-to-br from-cyan-600 to-blue-700 p-2.5 shadow-lg shadow-cyan-400/40">
              <ShieldCheck className="h-5 w-5 text-white sm:h-6 sm:w-6" />
            </div>
            <div className="flex flex-col">
              <span className={`text-base font-bold leading-none tracking-tight bg-gradient-to-r ${
                darkMode ? 'from-cyan-300 to-blue-300' : 'from-slate-900 to-slate-700'
              } bg-clip-text text-transparent sm:text-xl`}>BRGY-FineTrack</span>
              <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] bg-gradient-to-r from-cyan-500 to-blue-600 bg-clip-text text-transparent sm:text-[10px]">Calm, clear barangay service</span>
            </div>
          </div>

          <div className="hidden items-center gap-10 md:flex">
            {[
              { label: 'Home', id: 'home' },
              { label: 'Features', id: 'features' },
              { label: 'Portals', id: 'adaptive-portals' }
            ].map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a 
                  key={item.id} 
                  href={`#${item.id}`} 
                  className={`relative text-sm font-bold transition-all ${
                    isActive 
                      ? 'text-cyan-600' 
                      : darkMode ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-500 hover:text-cyan-600'
                  }`}
                >
                  {item.label}
                  {isActive && <span className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-cyan-600 to-blue-600 rounded-full"></span>}
                </a>
              );
            })}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-cyan-100 dark:hover:bg-slate-700 transition-colors"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-700" />}
            </button>
            <Link to="/login" className="group px-6 py-2.5 rounded-full border-2 border-gradient-r from-cyan-600 to-blue-600 bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-sm font-bold shadow-lg shadow-cyan-400/30 hover:shadow-xl hover:shadow-cyan-400/50 hover:-translate-y-0.5 transition-all active:scale-95">
              Portal Login
            </Link>
          </div>

          <button
            className={`rounded-lg p-2 md:hidden ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}
            onClick={() => setIsMenuOpen((value) => !value)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mx-3 mt-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl md:hidden"
            >
              <div className="flex flex-col gap-2">
                {[
                  { label: 'Home', id: 'home' },
                  { label: 'Features', id: 'features' },
                  { label: 'Portals', id: 'adaptive-portals' }
                ].map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`rounded-2xl px-4 py-3 text-sm font-bold transition-all ${isActive ? 'bg-cyan-50 text-cyan-600' : 'text-slate-500 hover:bg-slate-50 hover:text-cyan-600'}`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.label}
                    </a>
                  );
                })}
                <Link
                  to="/login"
                  className="mt-2 inline-flex items-center justify-center rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-bold text-white"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Portal Login
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section - Redesigned */}
      <section id="home" className="relative overflow-hidden pb-20 pt-28 sm:pt-36 md:pb-32 md:pt-48">
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div initial="hidden" animate="visible" variants={fadeInUp} className="text-center">
            {/* Hero Header */}
<div className="relative mb-6 inline-block">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-200/40 via-blue-200/30 to-cyan-200/40 blur-3xl -z-10 rounded-full scale-150"></div>



              <h1 className="text-4xl font-black leading-[1.1] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl">
                Smart barangay service.
              </h1>
            </div>

            {/* Trust Badges Row */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-4"
            >
              <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                darkMode 
                  ? 'bg-green-900/40 text-green-300 border border-green-700/50 hover:bg-green-900/60' 
                  : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
              }`}>
                <ShieldCheck className="w-4 h-4" />
                Bank-Grade Secure
              </div>
              <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                darkMode 
                  ? 'bg-blue-900/40 text-blue-300 border border-blue-700/50 hover:bg-blue-900/60' 
                  : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
              }`}>
                <Lock className="w-4 h-4" />
                Privacy Protected
              </div>
              <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                darkMode 
                  ? 'bg-purple-900/40 text-purple-300 border border-purple-700/50 hover:bg-purple-900/60' 
                  : 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100'
              }`}>
                <CheckCircle className="w-4 h-4" />
                24/7 Support
              </div>
            </motion.div>

            {/* Animated Stats Row */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-10 grid grid-cols-3 gap-4 sm:gap-6"
            >
              {[
                { number: '50K+', label: 'Residents', delay: 0.6 },
                { number: '99.9%', label: 'Uptime', delay: 0.7 },
                { number: '2M+', label: 'Requests', delay: 0.8 }
              ].map((stat) => (
                <motion.div
                  key={stat.label}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: stat.delay, duration: 0.5 }}
                  className={`rounded-xl p-4 sm:p-6 backdrop-blur-sm transition-all ${
                    darkMode
                      ? 'bg-slate-900/60 border border-slate-700/50 hover:bg-slate-900/80 hover:border-cyan-600/50'
                      : 'bg-slate-50/60 border border-slate-200/60 hover:bg-slate-100/60 hover:border-cyan-400/50'
                  }`}
                >
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 3, repeat: Infinity, delay: stat.delay }}
                    className="text-xl font-black sm:text-2xl bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent"
                  >
                    {stat.number}
                  </motion.div>
                  <div className={`text-xs font-semibold uppercase tracking-wide mt-2 ${
                    darkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* CTA with Glow Effect */}
            <div className="mt-12 flex flex-col gap-4 sm:flex-row items-center justify-center">
              <style>{`
                @keyframes glow-pulse {
                  0%, 100% { box-shadow: 0 0 20px rgba(34, 211, 238, 0.4), 0 0 40px rgba(6, 182, 212, 0.2); }
                  50% { box-shadow: 0 0 30px rgba(34, 211, 238, 0.6), 0 0 60px rgba(6, 182, 212, 0.3); }
                }
                .cta-glow {
                  animation: glow-pulse 2s ease-in-out infinite;
                }
                @keyframes float-up {
                  0%, 100% { transform: translateY(0px); }
                  50% { transform: translateY(-8px); }
                }
                .float-animation {
                  animation: float-up 3s ease-in-out infinite;
                }
              `}</style>
              <button 
                onClick={() => {
                  const portalsSection = document.getElementById('adaptive-portals');
                  if (portalsSection) {
                    portalsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="cta-glow group inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 px-8 py-4 font-bold text-white transition-all hover:-translate-y-1 sm:px-12 sm:py-5">
                Enter Portal
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </button>
              <Link 
                to="/login" 
                className={`inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 font-bold transition-all sm:px-12 sm:py-5 ${
                  darkMode
                    ? 'bg-slate-800 text-white border border-slate-700 hover:bg-slate-700/80 hover:border-cyan-600'
                    : 'bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-200/80 hover:border-cyan-400'
                }`}
              >
                Portal Login
                <LogIn className="w-5 h-5" />
              </Link>
            </div>

            {/* Scroll Indicator */}
            <motion.div 
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mt-16 flex justify-center"
            >
              <div className={`text-xs font-semibold uppercase tracking-widest flex items-center gap-2 ${
                darkMode ? 'text-slate-500' : 'text-slate-400'
              }`}>
                <ChevronDown className="w-4 h-4" />
                Scroll to explore
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Background Accents */}
        <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-full w-full -translate-x-1/2 opacity-30 sm:opacity-40">
          {darkMode ? (
            <>
              <div className="absolute left-[-18%] top-[-8%] h-[320px] w-[320px] rounded-full bg-cyan-600/30 blur-[120px] sm:left-[-10%] sm:h-[560px] sm:w-[560px] sm:blur-[160px]"></div>
              <div className="absolute bottom-0 right-[-15%] h-[260px] w-[260px] rounded-full bg-blue-600/20 blur-[110px] sm:right-[-5%] sm:h-[480px] sm:w-[480px] sm:blur-[150px]"></div>
            </>
          ) : (
            <>
              <div className="absolute left-[-18%] top-[-8%] h-[320px] w-[320px] rounded-full bg-cyan-100 blur-[100px] sm:left-[-10%] sm:h-[560px] sm:w-[560px] sm:blur-[140px]"></div>
              <div className="absolute bottom-0 right-[-15%] h-[260px] w-[260px] rounded-full bg-slate-200 blur-[90px] sm:right-[-5%] sm:h-[480px] sm:w-[480px] sm:blur-[120px]"></div>
            </>
          )}
        </div>
      </section>

      {/* 3 Feature Pillars Section */}
      <section id="features" className={`relative py-20 sm:py-24 md:py-32 transition-colors ${
        darkMode ? 'bg-gradient-to-b from-slate-900/50 to-slate-800/30' : 'bg-white'
      }`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Feature 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                darkMode 
                  ? 'bg-gradient-to-br from-cyan-600/40 to-blue-600/30 hover:from-cyan-600/60 hover:to-blue-600/40' 
                  : 'bg-gradient-to-br from-cyan-100 to-blue-100 hover:from-cyan-200 hover:to-blue-200'
              }`}>
                <FileText className={`h-8 w-8 ${darkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-3 text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Instant Requests</h3>
              <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>Request certificates and documents anytime, processed instantly.</p>
            </motion.div>

            {/* Feature 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-center"
            >
              <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                darkMode 
                  ? 'bg-gradient-to-br from-cyan-600/40 to-blue-600/30 hover:from-cyan-600/60 hover:to-blue-600/40' 
                  : 'bg-gradient-to-br from-cyan-100 to-blue-100 hover:from-cyan-200 hover:to-blue-200'
              }`}>
                <Zap className={`h-8 w-8 ${darkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-3 text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Zero Paperwork</h3>
              <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>All transactions digital and tracked in real-time.</p>
            </motion.div>

            {/* Feature 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-center"
            >
              <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                darkMode 
                  ? 'bg-gradient-to-br from-cyan-600/40 to-blue-600/30 hover:from-cyan-600/60 hover:to-blue-600/40' 
                  : 'bg-gradient-to-br from-cyan-100 to-blue-100 hover:from-cyan-200 hover:to-blue-200'
              }`}>
                <Shield className={`h-8 w-8 ${darkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-3 text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Transparent & Secure</h3>
              <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>Full encryption and audit trails for complete transparency.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* BENEFITS/WHY CHOOSE US SECTION - Premium Edition */}
      <section id="benefits" className={`py-20 sm:py-24 md:py-32 transition-colors ${
        darkMode ? 'bg-slate-900/50 border-t border-slate-600/30' : 'bg-gradient-to-b from-white via-slate-50 to-white border-t border-slate-100/50'
      }`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-12 text-center md:mb-16"
          >
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.22em] bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">Why Choose BRGY-FineTrack</p>
            <h2 className={`text-3xl font-black tracking-tight sm:text-4xl md:text-5xl ${
              darkMode ? 'text-white' : 'text-slate-900'
            }`}>
              Designed for modern communities
            </h2>
            <p className={`mx-auto mt-4 max-w-2xl text-base font-medium ${
              darkMode ? 'text-slate-400' : 'text-slate-600'
            }`}>
              Built with residents and officials in mind. Simple, secure, and built for the Filipino barangay.
            </p>
          </motion.div>

          {/* 2x3 Grid of Benefits */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            
            {/* Benefit 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <Zap className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Lightning Fast</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Process requests instantly without paper delays or bureaucratic bottlenecks.</p>
            </motion.div>

            {/* Benefit 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <Lock className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Bank-Grade Security</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Enterprise-level encryption protects citizen data with full compliance to Philippine data standards.</p>
            </motion.div>

            {/* Benefit 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <Eye className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Complete Transparency</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Full audit trails ensure accountability at every step of the process.</p>
            </motion.div>

            {/* Benefit 4 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <Users className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Made for Everyone</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Intuitive design for residents and powerful tools for barangay staff and officials.</p>
            </motion.div>

            {/* Benefit 5 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <TrendingUp className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Real-Time Insights</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Analytics dashboard shows service metrics, completion rates, and community engagement.</p>
            </motion.div>

            {/* Benefit 6 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className={`group rounded-2xl border-2 p-6 sm:p-8 transition-all hover:shadow-lg ${
                darkMode
                  ? 'border-slate-600/50 bg-slate-800/30 hover:border-cyan-400/50 hover:bg-cyan-500/5'
                  : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-cyan-200/30'
              }`}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
              }`}>
                <Smartphone className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
              </div>
              <h3 className={`mb-2 text-lg font-bold ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>Mobile First</h3>
              <p className={`text-sm leading-relaxed ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}>Fully responsive design works seamlessly on phones, tablets, and desktops.</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* Quick Stats Section - REMOVED FOR MINIMALIST DESIGN */}
      
      {/* Section 1: About (The Shift) - REMOVED FOR MINIMALIST DESIGN */}

      {/* Section 2: How It Works - REMOVED FOR MINIMALIST DESIGN */}

      {/* Adaptive Portals - Side by Side Comparison */}
      <section id="adaptive-portals" className={`scroll-mt-24 py-20 sm:py-24 md:py-32 transition-colors ${
        darkMode ? 'bg-slate-800/50' : 'bg-gradient-to-b from-slate-50 to-white'
      }`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-12 text-center md:mb-16"
          >
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.22em] bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">Role-aware entry points</p>
            <h2 className={`text-3xl font-black tracking-tight sm:text-4xl md:text-5xl ${
              darkMode ? 'text-white' : 'text-slate-900'
            }`}>
              Adaptive Portals
            </h2>
            <p className={`mx-auto mt-4 max-w-2xl text-base font-medium ${
              darkMode ? 'text-slate-400' : 'text-slate-600'
            }`}>
              One interface for every role—customized for residents and officials.
            </p>
          </motion.div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Resident Portal */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className={`rounded-3xl border-2 p-8 sm:p-10 transition-all hover:shadow-xl ${
                darkMode
                  ? 'border-slate-600 bg-slate-700/30 hover:border-cyan-400/50'
                  : 'border-slate-200 bg-white hover:border-cyan-400 hover:shadow-cyan-200/30'
              }`}
            >
              {/* Blue Tag */}
              <div className={`mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 ${
                darkMode 
                  ? 'bg-cyan-600/30 border border-cyan-500/50'
                  : 'bg-cyan-100'
              }`}>
                <div className={`h-2 w-2 rounded-full ${darkMode ? 'bg-cyan-400' : 'bg-cyan-600'}`}></div>
                <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`}>Resident Portal</span>
              </div>

              <div className="mb-8 flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                  darkMode ? 'bg-cyan-500/30' : 'bg-cyan-100'
                }`}>
                  <UserCircle className={`h-6 w-6 ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`} />
                </div>
                <h3 className={`text-2xl font-bold ${
                  darkMode ? 'text-white' : 'text-slate-900'
                }`}>For Residents</h3>
              </div>

              <ul className="space-y-4 mb-8">
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-cyan-600 font-bold">✓</span>
                  Request and download documents
                </li>
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-cyan-600 font-bold">✓</span>
                  View and pay fines
                </li>
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-cyan-600 font-bold">✓</span>
                  Book facilities and announcements
                </li>
              </ul>

              <Link to="/login" className="group inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-bold text-white hover:bg-cyan-700 transition-colors">
                Access Portal
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>

            {/* Official Portal */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`rounded-3xl border-2 p-8 sm:p-10 transition-all hover:shadow-xl ${
                darkMode
                  ? 'border-slate-600 bg-slate-700/30 hover:border-slate-400/50'
                  : 'border-slate-200 bg-white hover:border-slate-400 hover:shadow-slate-200/30'
              }`}
            >
              {/* Dark Tag */}
              <div className={`mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 ${
                darkMode
                  ? 'bg-blue-600/30 border border-blue-500/50'
                  : 'bg-slate-200'
              }`}>
                <div className={`h-2 w-2 rounded-full ${darkMode ? 'bg-blue-400' : 'bg-slate-600'}`}></div>
                <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-blue-300' : 'text-slate-700'}`}>Official Portal</span>
              </div>

              <div className="mb-8 flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                  darkMode ? 'bg-blue-600/20' : 'bg-slate-200'
                }`}>
                  <Settings className={`h-6 w-6 ${darkMode ? 'text-blue-400' : 'text-slate-700'}`} />
                </div>
                <h3 className={`text-2xl font-bold ${
                  darkMode ? 'text-white' : 'text-slate-900'
                }`}>For Officials</h3>
              </div>

              <ul className="space-y-4 mb-8">
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-slate-600 dark:text-slate-300 font-bold">✓</span>
                  Manage violations and fines
                </li>
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-slate-600 dark:text-slate-300 font-bold">✓</span>
                  Review and process requests
                </li>
                <li className={`flex items-start gap-3 text-sm font-medium ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <span className="text-slate-600 dark:text-slate-300 font-bold">✓</span>
                  Generate reports and analytics
                </li>
              </ul>

              <Link to="/login" className="group inline-flex items-center gap-2 rounded-xl bg-slate-700 dark:bg-slate-600 px-6 py-3 font-bold text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors">
                Access Portal
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 5: Dynamic Role Onboarding (The Split Gateway) - REMOVED FOR MINIMALIST DESIGN (Replaced with side-by-side comparison above) */}

      {/* Social Proof Section - REMOVED FOR MINIMALIST DESIGN */}

      {/* Mobile CTA */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t px-3 py-3 shadow-[0_-12px_30px_-20px_rgba(15,23,42,0.35)] backdrop-blur-md sm:hidden transition-colors ${
        darkMode
          ? 'border-slate-600/30 bg-slate-800/95'
          : 'border-slate-200 bg-white/95'
      }`}>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/login"
            className={`inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold active:scale-95 transition-colors ${
              darkMode
                ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                : 'bg-cyan-600 text-white hover:bg-cyan-700'
            }`}
          >
            Enter Portal
          </Link>
          <button
            onClick={() => {
              const portalsSection = document.getElementById('adaptive-portals');
              if (portalsSection) {
                portalsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            className={`inline-flex items-center justify-center rounded-2xl border-2 px-4 py-3 text-sm font-bold active:scale-95 transition-colors ${
              darkMode
                ? 'border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600'
                : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            Portals
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className={`pb-28 pt-14 md:pb-24 md:pt-24 border-t transition-colors ${
        darkMode
          ? 'border-slate-600/30 bg-slate-900'
          : 'border-slate-200/80 bg-white'
      }`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start gap-10 md:flex-row md:justify-between md:gap-12">
            <div className="max-w-sm">
              <div className="mb-5 flex items-center gap-3 sm:mb-6">
                <div className="bg-gradient-to-br from-cyan-600 to-blue-600 p-2 rounded-xl">
                  <ShieldCheck className="text-white w-5 h-5" />
                </div>
                <span className={`text-xl font-bold tracking-tight ${
                  darkMode ? 'text-white' : 'text-slate-900'
                }`}>BRGY-FineTrack</span>
              </div>
              <p className={`font-medium leading-relaxed ${
                darkMode ? 'text-slate-300' : 'text-slate-500'
              }`}>
                Empowering the modern Filipino community through secure digital infrastructure and transparent accountability.
              </p>
            </div>

            <div className="flex w-full flex-col gap-8 sm:flex-row sm:gap-14 md:w-auto md:gap-20">
              <div className="space-y-4">
                <h4 className={`font-bold uppercase tracking-widest text-[10px] ${
                  darkMode ? 'text-slate-300' : 'text-slate-900'
                }`}>Platform</h4>
                <ul className={`space-y-2 text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>Infrastructure</a></li>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>Security</a></li>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>Documentation</a></li>
                </ul>
              </div>
              <div className="space-y-4">
                <h4 className={`font-bold uppercase tracking-widest text-[10px] ${
                  darkMode ? 'text-slate-300' : 'text-slate-900'
                }`}>Community</h4>
                <ul className={`space-y-2 text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>About Us</a></li>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>Contact</a></li>
                  <li><a href="#" className={`transition-colors ${
                    darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
                  }`}>Support</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className={`mt-16 flex flex-col items-center justify-between gap-4 border-t pt-8 text-center md:mt-20 md:flex-row md:gap-6 md:text-left transition-colors ${
            darkMode ? 'border-slate-700/30' : 'border-slate-50'
          }`}>
            <p className={`text-xs font-bold uppercase tracking-widest ${
              darkMode ? 'text-slate-400' : 'text-slate-400'
            }`}>© 2026 BRGY-FineTrack.</p>
            <div className={`flex items-center gap-6 text-xs font-bold uppercase tracking-widest ${
              darkMode ? 'text-slate-400' : 'text-slate-400'
            }`}>
              <a href="#" className={`transition-colors ${
                darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
              }`}>Privacy Policy</a>
              <a href="#" className={`transition-colors ${
                darkMode ? 'hover:text-cyan-400' : 'hover:text-cyan-600'
              }`}>Terms of Use</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Reusable Components
const StepCard = ({ num, icon, title, desc }) => (
  <motion.div variants={fadeInUp} className="relative z-10 group">
    <div className="absolute -left-3 -top-10 z-0 text-5xl font-black bg-gradient-to-r from-cyan-100 to-blue-100 bg-clip-text text-transparent transition-colors duration-500 group-hover:from-cyan-200 group-hover:to-blue-200 sm:-left-6 sm:-top-12 sm:text-7xl">{num}</div>
    <div className="relative z-10">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-3xl border border-cyan-200/50 bg-gradient-to-br from-white to-cyan-50 shadow-lg shadow-cyan-200/30 transition-all duration-500 group-hover:-translate-y-2 group-hover:border-cyan-400 group-hover:shadow-xl group-hover:shadow-cyan-300/40 sm:mb-8 sm:h-16 sm:w-16">
        <div className="text-cyan-600">{React.cloneElement(icon, { size: 24 })}</div>
      </div>
      <h3 className="mb-3 text-lg font-black bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent sm:text-xl">{title}</h3>
      <p className="text-sm font-medium leading-relaxed text-slate-600">{desc}</p>
    </div>
  </motion.div>
);

export default LandingPage;
