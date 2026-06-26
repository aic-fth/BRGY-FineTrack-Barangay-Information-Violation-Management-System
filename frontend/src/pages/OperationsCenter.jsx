import React, { useState, useEffect } from 'react';
import { getSocket } from '../utils/socket';
import api from '../utils/api';
import IncidentCard from '../components/IncidentCard';
import AnalyticsPanel from '../components/AnalyticsPanel';
import { exportIncidentReport } from '../utils/exportUtils';

export default function OperationsCenter({ user }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch violations on mount
  useEffect(() => {
    fetchViolations();
    
    // Listen for real-time socket alerts
    const socket = getSocket();
    const handleSystemAlert = (data) => {
      console.log('System Alert:', data);
      // Re-fetch when new incidents are reported
      fetchViolations();
    };
    
    socket.on('system_alert', handleSystemAlert);
    
    return () => {
      socket.off('system_alert', handleSystemAlert);
    };
  }, []);

  const fetchViolations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/violations');
      setIncidents(response.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, status, method) => {
    try {
      await api.put(`/violations/${id}/status`, {
        status,
        payment_method: method,
        updated_by_role: user.role
      });
      // Refresh the list
      await fetchViolations();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0d14] text-white p-10 flex items-center justify-center">
        <div className="text-cyan-400 text-xl">Loading incidents...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0d14] text-white p-10 font-sans">
      <header className="mb-10 border-b border-gray-800 pb-4">
        <h1 className="text-4xl font-black tracking-tighter uppercase">
          Operations <span className="text-cyan-500 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">Center</span>
        </h1>
        <p className="text-gray-400 mt-2">Active Role: <span className="text-cyan-400 font-bold uppercase">{user.role}</span></p>
        
        {/* Quick Stats */}
        <div className="mt-4 flex gap-4">
          <div className="bg-[#121620] border border-orange-500 px-4 py-2 rounded">
            <span className="text-gray-400 text-sm">Pending Approval:</span>
            <span className="text-orange-400 ml-2 font-bold">
              {incidents.filter(i => i.status === 'Pending Approval').length}
            </span>
          </div>
          <div className="bg-[#121620] border border-cyan-500 px-4 py-2 rounded">
            <span className="text-gray-400 text-sm">Awaiting Payment:</span>
            <span className="text-cyan-400 ml-2 font-bold">
              {incidents.filter(i => i.status === 'Awaiting Payment').length}
            </span>
          </div>
          <div className="bg-[#121620] border border-green-500 px-4 py-2 rounded">
            <span className="text-gray-400 text-sm">Settled:</span>
            <span className="text-green-400 ml-2 font-bold">
              {incidents.filter(i => i.status === 'Closed/Settled').length}
            </span>
          </div>
        </div>
      </header>

      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-300 px-4 py-2 rounded mb-4">
          {error}
        </div>
      )}

      {/* PHASE 5: Analytics Panel - Captain Only */}
      {user.role === 'captain' && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-cyan-400 uppercase tracking-wider">Analytics</h2>
            <button 
              onClick={() => exportIncidentReport(incidents)}
              className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold py-2 px-4 rounded text-sm"
            >
              Export PDF Report
            </button>
          </div>
          <AnalyticsPanel 
            data={{
              total: incidents.length,
              minorCount: incidents.filter(i => i.severity === 'Minor').length,
              majorCount: incidents.filter(i => i.severity === 'Major').length,
              pending: incidents.filter(i => i.status === 'Pending Approval').length,
              settled: incidents.filter(i => i.status === 'Closed/Settled').length,
              byType: Object.entries(
                incidents.reduce((acc, inc) => {
                  const type = inc.ViolationType?.type_name || 'Unknown';
                  acc[type] = (acc[type] || 0) + 1;
                  return acc;
                }, {})
              ).map(([type, count]) => ({ type, count }))
            }} 
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {incidents.length === 0 ? (
          <div className="col-span-2 text-center py-10 text-gray-500">
            No incidents recorded yet.
          </div>
        ) : (
          incidents.map(inc => (
            <IncidentCard 
              key={inc.violation_id} 
              incident={inc} 
              role={user.role} 
              onUpdate={handleUpdate} 
            />
          ))
        )}
      </div>
    </div>
  );
}
