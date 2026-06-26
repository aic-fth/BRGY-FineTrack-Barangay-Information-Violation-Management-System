import React from 'react';
import { CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const TasksWidget = ({ role }) => {
  // Mock data - in production, fetch this from /api/dashboard/tasks
  const tasks = {
    captain: [
      { id: 1, label: 'Pending Clearances', count: 5, icon: FileText, color: 'text-brand-500' },
      { id: 2, label: 'Unresolved Violations', count: 2, icon: AlertCircle, color: 'text-red-500' }
    ],
    tanod: [
      { id: 1, label: 'Active Patrol Logs', count: 1, icon: CheckCircle2, color: 'text-brand-500' }
    ],
    resident: [
      { id: 1, label: 'Unpaid Fines', count: 1, icon: AlertCircle, color: 'text-red-500' },
      { id: 2, label: 'Document Ready', count: 1, icon: FileText, color: 'text-green-500' }
    ]
  };

  const currentTasks = tasks[role] || [];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-cyan-glow transition-shadow duration-300">
      <h3 className="text-sm font-bold uppercase tracking-wider mb-5 text-brand-900">
        Action Required
      </h3>
      <div className="space-y-4">
        {currentTasks.map((task, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={task.id} 
            className="flex items-center justify-between p-4 bg-slate-50 rounded-lg group hover:bg-brand-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <task.icon className={`w-5 h-5 ${task.color}`} />
              <span className="text-ink-900 font-medium group-hover:text-brand-700">{task.label}</span>
            </div>
            <span className="bg-white px-3 py-1 rounded-md text-sm font-bold shadow-sm border border-slate-100">
              {task.count}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default TasksWidget;

