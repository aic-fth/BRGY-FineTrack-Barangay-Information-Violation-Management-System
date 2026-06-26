import React from 'react';
import { motion } from 'framer-motion';

export const DashboardMockup = ({ isOfficial = false }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      whileHover={{ y: -10 }}
      className="relative"
    >
      {/* Glowing background */}
      <div className="absolute inset-0 -z-10 rounded-[36px] bg-gradient-to-br from-cyan-200/20 to-blue-200/20 blur-3xl" />
      
      {/* Dashboard mockup card */}
      <div className="rounded-[32px] border border-cyan-200/50 bg-gradient-to-br from-white via-cyan-50/50 to-blue-50/30 p-6 shadow-2xl shadow-cyan-300/30 sm:p-8 md:p-10">
        {/* Header bar */}
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-3 mb-6 sm:px-5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
              {isOfficial ? 'Official Portal' : 'Resident Portal'}
            </p>
            <p className="mt-1 text-lg font-black text-white">Dashboard</p>
          </div>
          <div className="flex gap-2">
            <div className="h-3 w-3 rounded-full bg-red-400" />
            <div className="h-3 w-3 rounded-full bg-amber-400" />
            <div className="h-3 w-3 rounded-full bg-green-400" />
          </div>
        </div>

        {/* Content grid */}
        <div className="space-y-4 sm:space-y-5">
          {isOfficial ? (
            <>
              {/* Official view */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="rounded-xl bg-gradient-to-br from-cyan-100 to-blue-100/50 p-3 sm:p-4 border border-cyan-200/30"
                >
                  <p className="text-[10px] font-bold uppercase text-slate-600">Pending Violations</p>
                  <p className="text-xl font-black text-cyan-600 mt-2 sm:text-2xl">24</p>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="rounded-xl bg-gradient-to-br from-amber-100 to-orange-100/50 p-3 sm:p-4 border border-amber-200/30"
                >
                  <p className="text-[10px] font-bold uppercase text-slate-600">Unpaid Fines</p>
                  <p className="text-xl font-black text-amber-600 mt-2 sm:text-2xl">₱12K</p>
                </motion.div>
              </div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 p-4 border border-slate-600/30 text-white"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Settlement Completion</p>
                <p className="text-2xl font-black mt-2">91.3%</p>
                <div className="mt-2 h-1 bg-slate-600 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-400 to-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: '91.3%' }}
                    transition={{ duration: 2, delay: 0.3 }}
                  />
                </div>
              </motion.div>
            </>
          ) : (
            <>
              {/* Resident view */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="rounded-xl bg-gradient-to-br from-cyan-100 to-blue-100/50 p-3 sm:p-4 border border-cyan-200/30"
                >
                  <p className="text-[10px] font-bold uppercase text-slate-600">Documents</p>
                  <p className="text-xl font-black text-cyan-600 mt-2 sm:text-2xl">3</p>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="rounded-xl bg-gradient-to-br from-green-100 to-emerald-100/50 p-3 sm:p-4 border border-green-200/30"
                >
                  <p className="text-[10px] font-bold uppercase text-slate-600">Status</p>
                  <p className="text-sm font-black text-green-600 mt-2">Approved</p>
                </motion.div>
              </div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="rounded-xl bg-gradient-to-r from-cyan-50 to-blue-50/50 p-4 border border-cyan-200/40"
              >
                <p className="text-[10px] font-bold uppercase text-slate-600">Latest Update</p>
                <p className="text-sm font-bold text-slate-900 mt-2">Your document request has been approved!</p>
              </motion.div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
};
