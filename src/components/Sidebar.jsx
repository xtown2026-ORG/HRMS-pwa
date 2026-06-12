import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarRange,
  Users,
  Settings,
  Building2,
  Briefcase,
  Layers,
  Clock,
  Monitor,
  UserCircle,
  BarChart3,
  Building,
  Wallet,
  MessageSquare,
  Database,
  ClipboardCheck,
  Plane,
  UserX
} from 'lucide-react';

import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '../utils/cn';
import { getStoredUser, persistStoredAuth } from '../utils/storage';
import api from '../services/api';
import sidebarLogo from '../../Logo/Screenshot 2026-04-04 170831.png';

const Sidebar = ({ open, onClose }) => {
  const [user, setUser] = useState(getStoredUser());
  const location = useLocation();

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    syncUser();

    const fetchProfile = async () => {
      try {
        const res = await api.get('/auth/profile');
        if (res.data?.success && res.data?.data) {
          const freshUser = res.data.data;
          setUser(freshUser);
          persistStoredAuth({ user: freshUser });
        }
      } catch {
        // Keep the stored user if the profile sync fails.
      }
    };

    fetchProfile();
    window.addEventListener('storage', syncUser);
    window.addEventListener('authchange', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('authchange', syncUser);
    };
  }, []);

  const role = String(user?.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN';
  const pathname = location.pathname || '';
  const isSuperAdminArea = pathname.startsWith('/superadmin');
  const isAdminArea = pathname.startsWith('/admin');
  const isAttendanceArea = pathname.startsWith('/attendance');
  const isEmployee = role === 'EMPLOYEE';

  const adminMenu = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/admin" },
    { name: "Employees", icon: Users, path: "/admin/employees" },
    { name: "Resign", icon: UserX, path: "/admin/resigned-employees" },
    { name: "Attendance", icon: CalendarRange, path: "/admin/attendance" },

    { name: "Daily Status", icon: ClipboardCheck, path: "/admin/daily-attendance" },
    { name: "Leaves", icon: CalendarRange, path: "/admin/leaves" },
    { name: "Users", icon: UserCircle, path: "/admin/users" },
    { name: "Department", icon: Layers, path: "/admin/masters/departments" },
    { name: "Designation", icon: Briefcase, path: "/admin/masters/designations" },
    { name: "Branch", icon: Building2, path: "/admin/masters/branches" },
    { name: "Shift", icon: Clock, path: "/admin/masters/shifts" },
    { name: "Device", icon: Monitor, path: "/admin/masters/devices" },
    { name: "Reports", icon: BarChart3, path: "/admin/reports" },
    { name: "Payroll", icon: Wallet, path: "/admin/payroll" },
    { name: "Chat", icon: MessageSquare, path: "/admin/chat" },
    { name: "OD Requests", icon: Plane, path: "/admin/od" },
    { name: "Settings", icon: Settings, path: "/admin/settings" }
  ];

  const menuSections = isSuperAdminArea
    ? [
        {
          label: "Overview",
          items: [
            { name: "Dashboard", icon: LayoutDashboard, path: "/superadmin" },
            { name: "Companies", icon: Building, path: "/superadmin/companies" },
            { name: "Admins", icon: UserCircle, path: "/superadmin/admins" },
            { name: "Settings", icon: Settings, path: "/superadmin/settings" },
            { name: "Integrations", icon: Database, path: "/superadmin/integrations" }
          ]
        }
      ]
    : isAdminArea
      ? [
          {
            label: "Overview",
            items: [adminMenu[0]]
          },
          {
            label: "Manage",
            items: adminMenu.slice(1, 14)
          },
          {
            label: "Workspace",
            items: [
              { name: "Chat", icon: MessageSquare, path: "/admin/chat" },
              { name: "OD Requests", icon: Plane, path: "/admin/od" },
              { name: "Integrations", icon: Database, path: "/admin/integrations" },
              { name: "Settings", icon: Settings, path: "/admin/settings" }
            ]
          }
        ]
      : isAttendanceArea
        ? isEmployee
          ? [
              {
                label: "Overview",
                items: [
                  { name: "Dashboard", icon: LayoutDashboard, path: "/attendance" },
                  { name: "Attendance", icon: CalendarRange, path: "/attendance/attendance" },
                  { name: "Daily Status", icon: ClipboardCheck, path: "/attendance/daily-status" },
                  { name: "Leaves", icon: CalendarRange, path: "/attendance/leaves" },
                  { name: "Payroll", icon: Wallet, path: "/attendance/payroll" },
                  { name: "Chat", icon: MessageSquare, path: "/attendance/chat" },
                  { name: "Apply OD", icon: Plane, path: "/attendance/od" },
                  { name: "Profile", icon: UserCircle, path: "/attendance/profile" }
                ]
              }
            ]
          : [
              {
                label: "Attendance",
                items: [
                  { name: "Attendance", icon: CalendarRange, path: "/attendance" },
                  { name: "Settings", icon: Settings, path: "/attendance/settings" }
                ]
              }
            ]
        : [
            {
              label: "Overview",
              items: [
                { name: "Dashboard", icon: LayoutDashboard, path: "/admin", roles: ['USER'] },
                { name: "Attendance", icon: CalendarRange, path: "/attendance", roles: ['USER', 'EMPLOYEE'] },
                { name: "Settings", icon: Settings, path: "/attendance/settings", roles: ['USER', 'EMPLOYEE'] }
              ].filter((item) => item.roles.includes(role))
            }
          ];

  const navItemCls = (isActive) =>
    cn(
      'group flex items-center gap-3 rounded-2xl h-11 px-4 transition-all duration-200 overflow-hidden cursor-pointer w-full',
      isActive
        ? 'bg-white/18 text-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] border border-white/25'
        : 'text-white/82 hover:bg-white/10 hover:text-white border border-transparent'
    );

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'visible opacity-100' : 'invisible opacity-0'
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          'sidebar sidebar-mobile fixed left-0 bottom-0 z-40 flex w-[280px] flex-col px-4 pt-4 pb-6 shadow-2xl transition-all duration-300 ease-in-out lg:sticky lg:left-auto lg:top-6 lg:bottom-auto lg:translate-x-0 lg:shrink-0 lg:h-[calc(100vh-3rem)] lg:rounded-[20px]',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
        style={{
          top: 'calc(5rem + env(safe-area-inset-top))',
          background: 'linear-gradient(180deg, rgba(var(--color-primary),0.98) 0%, rgba(var(--color-primary-hover),0.98) 100%)',
          color: 'white',
          boxShadow: '0 18px 36px -20px rgba(0,0,0,0.45)'
        }}
      >
        <div className="sidebar-header mb-4 flex items-center gap-3 px-2 py-2">
          <div className="logo-box flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white font-semibold shadow-inner ring-1 ring-white/15">
            <img src={sidebarLogo} alt="WorkZen logo" className="h-full w-full rounded-2xl object-cover" />
          </div>
          <div className="brand-text flex flex-col min-w-0 text-white">
            <span className="brand-title truncate text-[15px] font-semibold">WorkZen</span>
            <span className="brand-subtitle text-[11px] uppercase tracking-[0.16em] text-white/70 leading-tight">
              Attendance Management System
            </span>
          </div>
        </div>

        <nav className="sidebar-content flex-1 overflow-y-auto pr-1" style={{ scrollbarColor: 'rgba(255,255,255,0.35) transparent' }}>
          {menuSections.map((section) => (
            <div key={section.label} className="mb-5">
              <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
                {section.label}
              </p>
              <div className="space-y-2">
                {section.items.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    end={item.path === "/admin" || item.path === "/superadmin" || item.path === "/attendance"}
                    className={({ isActive }) => navItemCls(isActive)}
                    onClick={onClose}
                  >
                    <item.icon size={20} className="shrink-0" />
                    <span className="whitespace-nowrap text-[14px] font-medium">
                      {item.name}
                    </span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
