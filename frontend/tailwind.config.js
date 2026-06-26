/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#e0fbfc',
          100: '#c2f2f7',
          500: '#00d2ff', // Vibrant Neon Cyan
          600: '#00a3cc',
          700: '#007a99',
          900: '#0a192f', // Deep professional blue background
        },
        ink: {
          900: '#0f172a',
          600: '#475569'
        },
        // Premium Linear-style grays
        gray: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
          950: '#09090b',
        }
      },
      boxShadow: {
        'cyan-glow': '0 0 15px rgba(0, 210, 255, 0.3)',
        // Premium subtle shadows (Linear-style)
        'subtle': '0 1px 2px rgba(0,0,0,0.04)',
        'card': '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)',
        'elevated': '0 4px 6px -1px rgba(0,0,0,0.02), 0 2px 4px -2px rgba(0,0,0,0.02)',
        'float': '0 10px 15px -3px rgba(0,0,0,0.03), 0 4px 6px -4px rgba(0,0,0,0.02)',
        'glow-blue': '0 0 20px -3px rgba(59,130,246,0.15)',
        'glow-emerald': '0 0 20px -3px rgba(16,185,129,0.15)',
        'glow-amber': '0 0 20px -3px rgba(245,158,11,0.15)',
        'glow-rose': '0 0 20px -3px rgba(244,63,94,0.15)',
      },
      animation: {
        'shimmer': 'shimmer 2s infinite linear',
        'pulse-subtle': 'pulse-subtle 2s ease-in-out infinite',
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.4s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        'tooltip-in': 'tooltip-in 160ms cubic-bezier(0.2,0.9,0.2,1) forwards',
        'skeleton-wave': 'skeleton-wave 1.6s ease-in-out infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-subtle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'tooltip-in': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'skeleton-wave': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      fontFamily: {
        'sans': ['Manrope', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      backgroundImage: {
        'vignette': 'radial-gradient(ellipse at center, rgba(2,6,23,0.06), rgba(2,6,23,0) 40%)',
        'grain': "url('data:image/svg+xml;utf8,%%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'1200\' height=\'1200\' viewBox=\'0 0 1200 1200\'%3E%%3Cfilter id=\'n\' x=\'0\' y=\'0\' width=\'100%\' height=\'100%\'%3E%%3CfeTurbulence baseFrequency=\'0.8\' numOctaves=\'1\' stitchTiles=\'stitch\'/%3E%%3C/feTurbulence%%3E%%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%%3C/feColorMatrix%%3E%%3C/filter%%3E%%3Crect width=\'100%\' height=\'100%\' filter=\'url(%23n)\' opacity=\'0.03\'/%3E%%3C/svg%3E')"
      },
    },
  },
  plugins: [],
}

