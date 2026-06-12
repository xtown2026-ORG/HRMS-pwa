import React, { useMemo, useState, useEffect } from 'react';
import { Bell, Palette, User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useTheme } from '../hooks/useTheme.jsx';
import { getStoredUser, clearStoredAuth, persistStoredAuth } from '../utils/storage';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

import Dropdown from './Dropdown';

const Topbar = ({ onToggleSidebar }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [activeMenu, setActiveMenu] = useState(null);
  const { theme, setTheme, themes, customTheme, setCustomTheme } = useTheme();
  const [customColor, setCustomColor] = useState(customTheme.primary);

  // Sync profile data on mount to ensure fresh state (Fixes 500/Consistency issues)
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/auth/profile');
        if (res.data?.success) {
          const freshUser = res.data.data;
          setUser(freshUser);
          persistStoredAuth({ user: freshUser });
        }
      } catch (err) {
        console.error("Profile sync failed:", err);
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    setCustomColor(customTheme.primary);
  }, [customTheme.primary]);

  const notifications = useMemo(() => ([
    {
      id: 1,
      title: 'Attendance Review',
      detail: '3 delayed check-ins pending manual approval.',
      time: '2m ago'
    },
    {
      id: 2,
      title: 'Sync Complete',
      detail: 'Workforce snapshots refreshed across all branches.',
      time: '1h ago'
    },
  ]), []);

  const toggleMenu = (e, menu) => {
    if (e) e.stopPropagation();
    setActiveMenu(prev => prev === menu ? null : menu);
  };

  const handleLogout = () => {
    clearStoredAuth();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getInitials = () => {
    const displayName = user?.employeeInfo?.name || user?.name || user?.username || 'U';
    return displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getProfileImageSrc = (value) => {
    if (!value) return '';
    if (value.startsWith('http')) return value;

    return value.startsWith('/') ? value : `/${value}`;
  };

  const activeTheme = theme === 'custom'
    ? { value: 'custom', label: 'Custom', swatch: customTheme.primary }
    : themes.find((item) => item.value === theme) || themes[0];
  const companyName = user?.company_name || user?.company?.name || (user?.role?.toUpperCase() === 'SUPERADMIN' ? 'All Companies' : 'Company');
  const settingsPath = user?.role?.toUpperCase() === 'SUPERADMIN'
    ? '/superadmin/settings'
    : user?.role?.toUpperCase() === 'EMPLOYEE'
      ? '/attendance/settings'
      : '/admin/settings';

  const profilePath = user?.role?.toUpperCase() === 'SUPERADMIN'
    ? '/superadmin/profile'
    : user?.role?.toUpperCase() === 'EMPLOYEE'
      ? '/attendance/profile'
      : '/admin/profile';

  return (
    <header
      className="sticky top-0 z-[120] border-b border-black/5 bg-white/82 backdrop-blur-2xl shadow-[0_1px_0_rgba(15,23,42,0.04)]"
      style={{ top: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between gap-4 px-6">
        <div className="flex min-w-0 items-center gap-3 overflow-hidden">
          <button
            type="button"
            className="brand-container flex min-w-0 items-center gap-2 sm:gap-3 text-left outline-none cursor-pointer overflow-hidden"
            onClick={onToggleSidebar}
          >
            <div
              className="flex h-9 w-9 sm:h-11 sm:w-11 flex-shrink-0 items-center justify-center rounded-2xl text-white font-black text-lg"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
                boxShadow: '0 8px 20px rgba(var(--color-primary), 0.22)',
              }}
            >
              W
            </div>
            <div className="min-w-0 max-w-[120px] sm:max-w-[180px]">
              <p className="brand-text whitespace-nowrap text-[14px] font-extrabold text-[#111827] sm:text-[15px] md:text-[16px]">WorkZen</p>
              <p className="topbar-brand-subtitle truncate text-[11px] font-medium text-[rgb(var(--color-muted))]" title={companyName}>{companyName}</p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Theme Toggle */}
          <div className="relative">
              <button
                type="button"
                onClick={(e) => toggleMenu(e, 'theme')}
                className="icon-btn outline-none gap-2 px-3 w-auto sm:min-w-[120px]"
                data-dropdown-trigger
            >
              <Palette className="h-4.5 w-4.5" style={{ color: 'rgb(var(--color-primary))' }} />
              <span className="hidden sm:inline text-sm font-semibold text-gray-700">{activeTheme.label}</span>
            </button>

            <Dropdown 
              isOpen={activeMenu === 'theme'} 
              onClose={() => setActiveMenu(null)}
              width="320px"
              className="topbar-dropdown"
            >
              <div className="mb-4">
                <h4 className="text-[15px] font-bold text-gray-900">Workspace Theme</h4>
                <p className="text-[12px] text-gray-500">Choose your visual style</p>
              </div>
                <div className="grid gap-2">
                  {themes.map((item) => (
                    <button
                      key={item.value}
                      onClick={() => {
                        setTheme(item.value);
                        if (item.value !== 'custom') setActiveMenu(null);
                      }}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        theme === item.value ? 'border-transparent' : 'bg-gray-50 border-transparent hover:bg-gray-100'
                      }`}
                      style={theme === item.value ? { background: 'rgb(var(--color-primary-soft))', borderColor: 'rgba(var(--color-primary), 0.18)' } : undefined}
                  >
                    <span className="text-sm font-semibold text-gray-700">{item.label}</span>
                    <div className="h-4 w-4 rounded-full border border-white" style={{ background: item.value === 'custom' ? customTheme.primary : item.swatch }} />
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-3">
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => {
                      const nextColor = e.target.value;
                      setCustomColor(nextColor);
                      setCustomTheme({ primary: nextColor });
                      setTheme('custom');
                    }}
                    className="h-11 w-14 rounded-xl border border-gray-200 bg-white p-1"
                    aria-label="Custom theme color"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-700">Custom color</p>
                    <p className="text-[11px] text-gray-500">Pick your own primary accent</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTheme({ primary: customColor });
                      setTheme('custom');
                      setActiveMenu(null);
                    }}
                    className="btn-primary flex-1"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomColor(customTheme.primary);
                    }}
                    className="btn-secondary flex-1"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </Dropdown>
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => toggleMenu(e, 'notifications')}
              className="icon-btn relative outline-none"
              data-dropdown-trigger
            >
              <Bell className="h-5 w-5" />
              <span
                className="absolute right-3 top-3 h-2 w-2 rounded-full border-2 border-white"
                style={{
                  background: 'rgb(var(--color-primary))',
                  boxShadow: '0 0 0 4px rgba(var(--color-primary), 0.18)',
                }}
              />
            </button>

            <Dropdown 
              isOpen={activeMenu === 'notifications'} 
              onClose={() => setActiveMenu(null)}
              width="340px"
              className="topbar-dropdown"
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-[15px] font-bold text-gray-900">Activity Center</h4>
                <span
                  className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                  style={{
                    color: 'rgb(var(--color-primary))',
                    background: 'rgb(var(--color-primary-soft))',
                  }}
                >
                  New
                </span>
              </div>
              <div className="grid gap-2">
                {notifications.map((item) => (
                  <div key={item.id} className="notification-item">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-[13px] font-bold text-gray-900">{item.title}</p>
                      <span className="text-[10px] text-gray-400">{item.time}</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
              <button
                className="w-full mt-4 py-2 text-[12px] font-bold transition-colors rounded-xl"
                style={{
                  color: 'rgb(var(--color-primary))',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgb(var(--color-primary-soft))';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                View full report
              </button>
            </Dropdown>
          </div>

          {/* Profile */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => toggleMenu(e, 'profile')}
              className="flex items-center gap-3 pl-1 pr-3 py-1 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-gray-100 transition-all outline-none"
              data-dropdown-trigger
            >
              <div 
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-bold text-sm shadow-sm overflow-hidden"
                style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' }}
              >
                {getProfileImageSrc(user?.profile_image || user?.profileImage) ? (
                  <img 
                    src={getProfileImageSrc(user?.profile_image || user?.profileImage)} 
                    alt="profile" 
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  getInitials()
                )}
              </div>
              <div className="hidden text-left md:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  {user?.role?.toUpperCase() || 'USER'}
                </p>
                <p className="max-w-[100px] truncate text-sm font-semibold text-gray-700">
                  {user?.employeeInfo?.name || user?.name || user?.username || 'Admin'}
                </p>
              </div>
              <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${activeMenu === 'profile' ? 'rotate-180' : ''}`} />
            </button>

            <Dropdown 
              isOpen={activeMenu === 'profile'} 
              onClose={() => setActiveMenu(null)}
              width="220px"
            >
              <div className="px-2 py-1 mb-2 border-b border-gray-50 pb-3">
                <p className="text-[13px] font-bold text-gray-900 truncate">{user?.employeeInfo?.name || user?.name || user?.username}</p>
                <p className="text-[11px] text-gray-500 truncate">{user?.email || 'System Administrator'}</p>
              </div>
              <div className="grid gap-1">
                <Link
                  to={profilePath}
                  onClick={() => setActiveMenu(null)}
                  className="profile-item"
                >
                  <div
                    className="p-2 rounded-lg"
                    style={{
                      background: 'rgb(var(--color-primary-soft))',
                      color: 'rgb(var(--color-primary))',
                    }}
                  >
                    <User className="h-4 w-4" />
                  </div>
                  <span className="text-[13px] font-semibold text-gray-700">Manage Account</span>
                </Link>
                <Link
                  to={settingsPath}
                  onClick={() => setActiveMenu(null)}
                  className="profile-item"
                >
                  <div
                    className="p-2 rounded-lg"
                    style={{
                      background: 'rgb(var(--color-primary-soft))',
                      color: 'rgb(var(--color-primary))',
                    }}
                  >
                    <Settings className="h-4 w-4" />
                  </div>
                  <span className="text-[13px] font-semibold text-gray-700">Settings</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="profile-item w-full flex items-center group"
                >
                  <div className="p-2 bg-red-50 rounded-lg text-red-500 group-hover:bg-red-100 transition-colors">
                    <LogOut className="h-4 w-4" />
                  </div>
                  <span className="text-[13px] font-semibold text-red-600">Sign out</span>
                </button>
              </div>
            </Dropdown>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
