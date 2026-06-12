import React, { useState, useEffect } from 'react';
import { Building2, Users, Crown, TrendingUp, Plus, Database, Settings } from 'lucide-react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { getStoredUser } from '../utils/storage';

const SuperAdminDashboard = () => {
  const currentUser = getStoredUser();
  const isSuperAdmin = String(currentUser?.role || '').toUpperCase() === 'SUPERADMIN';
  const [stats, setStats] = useState({ companies: 0, admins: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSuperAdmin) return;
    const load = async () => {
      const [companiesRes, adminsRes] = await Promise.allSettled([
        api.get('/superadmin/companies'),
        api.get('/superadmin/admins'),
      ]);
      setStats({
        companies: companiesRes.status === 'fulfilled' ? companiesRes.value.data.data.length : 0,
        admins: adminsRes.status === 'fulfilled' ? adminsRes.value.data.data.length : 0,
      });
    };
    load();
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="layout-wrapper page-stack">
        <div className="card-3d bg-white p-6">
          <h1 className="text-xl font-bold text-gray-900">Access denied</h1>
          <p className="mt-2 text-sm text-gray-500">Only SuperAdmin can view this dashboard.</p>
        </div>
      </div>
    );
  }

  const cards = [
    { label: 'Total Companies', value: stats.companies, icon: Building2, color: 'from-blue-500 to-blue-700', action: () => navigate('/superadmin/companies') },
    { label: 'Total Admins', value: stats.admins, icon: Users, color: 'from-emerald-500 to-emerald-700', action: () => navigate('/superadmin/admins') },
    { label: 'Database Integrations', value: 'Settings', icon: Database, color: 'from-slate-700 to-slate-900', action: () => navigate('/superadmin/settings') },
  ];

  return (
    <div className="layout-wrapper page-stack">
      <div>
        <div className="flex items-center gap-2 sm:gap-3 mb-1">
          <Crown className="text-yellow-400 size-6 sm:size-7" />
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">WorkZen Dashboard</h1>
        </div>
        <p className="text-slate-500 font-medium text-xs sm:text-sm ml-8 sm:ml-10">System-wide overview for SuperAdmin</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {cards.map(({ label, value, icon: Icon, color, action }) => (
          <button
            key={label}
            onClick={action}
            className={`bg-gradient-to-br ${color} rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-left shadow-xl hover:scale-[1.02] transition-all`}
          >
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center">
                <Icon size={20} className="text-white sm:hidden" />
                <Icon size={28} className="text-white hidden sm:block" />
              </div>
              <TrendingUp size={16} className="text-white/50 sm:size-5" />
            </div>
            <p className="text-3xl sm:text-4xl font-black text-white">{value}</p>
            <p className="text-white/70 font-bold text-xs sm:text-sm mt-1">{label}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigate('/superadmin/companies')}
          className="flex items-center gap-3 p-5 bg-slate-900 border border-slate-800 rounded-2xl text-slate-300 hover:border-yellow-400/30 hover:text-yellow-400 transition-all font-bold"
        >
          <Plus size={20} />
          Add New Company
        </button>
        <button
          onClick={() => navigate('/superadmin/settings')}
          className="flex items-center gap-3 p-5 bg-slate-900 border border-slate-800 rounded-2xl text-slate-300 hover:border-yellow-400/30 hover:text-yellow-400 transition-all font-bold"
        >
          <Settings size={20} />
          Open Integrations
        </button>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
