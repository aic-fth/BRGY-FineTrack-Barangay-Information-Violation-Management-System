import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { History, Shield, User } from 'lucide-react';

const AuditLogTable = () => {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    axios.get('/api/admin/logs', { withCredentials: true })
      .then(res => setLogs(res.data))
      .catch(console.error);
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center gap-3 bg-brand-900 text-white">
        <Shield className="text-brand-500 w-5 h-5" />
        <h2 className="font-semibold tracking-wide">System Audit Logs</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-ink-600 text-xs uppercase tracking-wider">
            <tr>
              <th className="p-4 font-medium">Timestamp</th>
              <th className="p-4 font-medium">User</th>
              <th className="p-4 font-medium">Action</th>
              <th className="p-4 font-medium">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.log_id} className="hover:bg-brand-50 transition-colors">
                <td className="p-4 text-sm text-ink-600">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center">
                      <User className="w-4 h-4 text-brand-600" />
                    </div>
                    <span className="text-sm font-medium text-ink-900">{log.username}</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-600 border border-brand-100">
                    {log.action}
                  </span>
                </td>
                <td className="p-4 text-sm text-ink-600">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLogTable;

