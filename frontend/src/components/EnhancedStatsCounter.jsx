import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export const EnhancedStatsCounter = ({ end, label, suffix = '%' }) => {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          
          let startTime;
          const duration = 2000;

          const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            setCount(Math.floor(end * progress));

            if (progress < 1) {
              requestAnimationFrame(animate);
            }
          };

          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, [end, hasAnimated]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-3xl border border-cyan-200/50 bg-gradient-to-br from-cyan-50 to-blue-50/30 p-6 text-center sm:p-8"
    >
      <motion.div
        className="relative"
        animate={hasAnimated ? { textShadow: [
          '0 0 20px rgba(0, 210, 255, 0.2)',
          '0 0 40px rgba(0, 210, 255, 0.4)',
          '0 0 20px rgba(0, 210, 255, 0.2)'
        ] } : {}}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <p className="text-2xl font-black tracking-tighter bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent sm:text-3xl">
          {count}{suffix}
        </p>
      </motion.div>
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2">{label}</p>
    </motion.div>
  );
};
