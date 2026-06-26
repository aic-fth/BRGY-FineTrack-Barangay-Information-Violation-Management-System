import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

const AnalyticsPanel = ({ data, title = 'Enforcement Analytics' }) => {
  // Transform data for chart
  const chartData = [
    { name: 'Minor', count: data?.minorCount || 0, fill: '#22d3ee' },
    { name: 'Major', count: data?.majorCount || 0, fill: '#f97316' }
  ];

  const typeData = (data?.byType || []).map(item => ({
    name: item.type?.slice(0, 12) || 'Unknown',
    count: item.count,
    fill: item.count > 3 ? '#f97316' : '#22d3ee'
  }));

  return (
    <div className="bg-[#121620] p-6 rounded-xl border border-gray-800 shadow-lg">
      <h2 className="text-cyan-400 font-bold mb-4 uppercase tracking-widest">{title}</h2>
      
      <div className="grid grid-cols-2 gap-6">
        {/* Severity Distribution */}
        <div>
          <p className="text-gray-400 text-xs mb-2 uppercase">By Severity</p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis allowDecimals tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8 }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Violation Type Distribution */}
        <div>
          <p className="text-gray-400 text-xs mb-2 uppercase">By Type</p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-45} textAnchor="end" />
                <YAxis allowDecimals tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8 }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-800">
        <div className="text-center">
          <p className="text-2xl font-black text-cyan-400">{data?.total || 0}</p>
          <p className="text-[10px] uppercase text-gray-500">Total</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-black text-orange-400">{data?.pending || 0}</p>
          <p className="text-[10px] uppercase text-gray-500">Pending</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-black text-green-400">{data?.settled || 0}</p>
          <p className="text-[10px] uppercase text-gray-500">Settled</p>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPanel;
