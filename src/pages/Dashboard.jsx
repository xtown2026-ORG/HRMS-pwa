import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock3,
  Users,
  UserCheck,
  UserX,
  Activity,
  Sparkles
} from 'lucide-react';
import api from '../services/api';
const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    present: 0,
    absent: 0,
    late: 0,
    total: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/dashboard');
        const result = response.data;
        if (result.success) {
          setStats({
            present: result.data.present || 0,
            absent: result.data.absent || 0,
            late: result.data.late || 0,
            total: result.data.totalEmployees || 0
          });
        }
      } catch (error) {
        console.error("Dashboard stats fetch failed:", error);
      }
    };
    fetchStats();
  }, []);

  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="layout-wrapper page-stack animate-in fade-in duration-500">
      <section
        className="relative isolate overflow-hidden rounded-[24px] text-white"
        style={{
          background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 55%, rgb(var(--color-primary-hover)) 100%)',
          backgroundImage:
            'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 55%, rgb(var(--color-primary-hover)) 100%), radial-gradient(circle at top right, rgba(255,255,255,0.16), transparent 40%)',
          boxShadow: '0 25px 80px rgba(17, 24, 39, 0.2)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 22%, rgba(255,255,255,0.14), transparent 16%), radial-gradient(circle at 82% 28%, rgba(255,255,255,0.1), transparent 14%), radial-gradient(circle at 68% 78%, rgba(255,255,255,0.07), transparent 18%)',
          }}
        />
        <div className="relative px-4 py-6 sm:px-5 sm:py-7 lg:px-7 lg:py-7">
          <div className="grid gap-4 lg:grid-cols-[1fr_0.88fr] lg:items-center lg:gap-7">
            <div className="space-y-3.5">
              <div className="dashboard-banner-header inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.22em] text-white shadow-[0_8px_20px_rgba(0,0,0,0.12)]">
                <Sparkles className="h-3.5 w-3.5" />
                WorkZen Experience
              </div>
              <div className="space-y-2">
                <h1 className="text-[28px] font-bold tracking-[-0.04em] sm:text-[32px] lg:text-[32px] text-white">
                  WorkZen Dashboard
                </h1>
                <p className="max-w-xl text-[12px] leading-6 text-white/85 sm:text-[13px]">
                  A clean workforce cockpit with attendance snapshots, action cards, and quick access to operational modules.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="rounded-full border border-white/25 bg-white/15 px-3 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
                  <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/70">Today</p>
                  <p className="mt-1 text-[12px] font-semibold text-white">{time.toLocaleDateString()}</p>
                </div>
                <div className="rounded-full border border-white/25 bg-white/15 px-3 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
                  <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/70">Updated</p>
                  <p className="mt-1 text-[12px] font-semibold text-white">{time.toLocaleTimeString()}</p>
                </div>
              </div>
            </div>

            <div className="relative min-h-[270px] sm:min-h-[280px]">
              <div
                className="absolute left-16 top-4 h-32 w-32 rounded-full blur-[40px] opacity-30"
                style={{ background: 'rgba(var(--color-primary), 0.55)' }}
              />
              <div
                className="absolute right-8 top-6 h-28 w-28 rounded-full blur-[40px] opacity-20"
                style={{ background: 'rgba(255,255,255,0.75)' }}
              />
              <div
                className="absolute bottom-8 left-16 h-24 w-24 rounded-full blur-[40px] opacity-20"
                style={{ background: 'rgba(var(--color-primary-soft), 0.9)' }}
              />

              <button
                type="button"
                onClick={() => navigate('/admin/attendance')}
                className="absolute left-0 top-2 z-10 w-[66%] max-w-[280px] -rotate-12 rounded-[16px] border p-3 text-left text-[#0f172a] shadow-[0_20px_50px_rgba(0,0,0,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-white/30"
                style={{
                  background: 'rgba(255, 255, 255, 0.28)',
                  borderColor: 'rgba(255,255,255,0.3)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500 truncate">Check-in</p>
                    <p className="mt-1 text-[18px] sm:text-[21px] font-bold tracking-[-0.04em] text-[#0f172a]">09:15 AM</p>
                  </div>
                  <div className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-semibold text-[rgb(var(--color-primary))] whitespace-nowrap">
                    Shift Live
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-white/18 p-2">
                  <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-[rgb(var(--color-primary))] shadow-[0_10px_20px_rgba(36,85,234,0.12)]">
                    <Clock3 className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500 truncate">Attendance</p>
                    <p className="mt-0.5 text-[11px] sm:text-[13px] font-semibold text-[#0f172a] truncate">Present, on time</p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/attendance')}
                className="absolute right-0 top-10 z-20 w-[60%] max-w-[260px] rotate-6 rounded-[16px] border p-3 text-left text-[#0f172a] shadow-[0_20px_50px_rgba(0,0,0,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-white/30"
                style={{
                  background: 'rgba(255, 255, 255, 0.28)',
                  borderColor: 'rgba(255,255,255,0.3)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500 truncate">Quick action</p>
                    <p className="mt-1 text-[13px] sm:text-[14px] font-bold text-[#0f172a] truncate">Mark attendance</p>
                  </div>
                  <div className="rounded-full bg-white/80 px-2 py-1 text-[9px] font-semibold text-[rgb(var(--color-primary))] shadow-[0_8px_20px_rgba(251,191,36,0.16)] whitespace-nowrap">
                    New
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-[12px] bg-white/60 p-1.5 text-center shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
                    <p className="text-[10px] font-bold text-[rgb(var(--color-primary))]">P</p>
                  </div>
                  <div className="rounded-[12px] bg-white/60 p-1.5 text-center shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
                    <p className="text-[10px] font-bold text-[rgb(var(--color-primary))]">A</p>
                  </div>
                  <div className="rounded-[12px] bg-white/60 p-1.5 text-center shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
                    <p className="text-[10px] font-bold text-[rgb(var(--color-primary))]">L</p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/reports')}
                className="absolute bottom-0 left-10 z-0 w-[52%] rotate-3 rounded-[16px] border p-3 text-left text-[#0f172a] shadow-[0_20px_50px_rgba(0,0,0,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-white/30"
                style={{
                  background: 'rgba(255, 255, 255, 0.28)',
                  borderColor: 'rgba(255,255,255,0.3)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">Month summary</p>
                    <p className="mt-1 text-[14px] font-bold text-[#0f172a]">Attendance insights</p>
                  </div>
                  <div className="h-10 w-10 rounded-[14px] bg-white/70 shadow-[0_8px_20px_rgba(0,0,0,0.08)]" />
                </div>
                <div className="mt-4 h-2 rounded-full bg-white/20">
                  <div className="h-full w-[72%] rounded-full bg-[rgb(var(--color-primary))]" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          className="rounded-[24px] border p-4 shadow-[0_10px_25px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(91,33,182,0.12)] sm:p-5"
          style={{
            background: 'rgba(255,255,255,0.95)',
            borderColor: 'rgba(var(--color-primary),0.14)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[rgb(var(--color-muted))]">Present</p>
              <p className="mt-4 text-[34px] font-black leading-none text-[rgb(var(--color-text))] sm:text-[38px]">{stats.present}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div
          className="rounded-[24px] border p-4 shadow-[0_10px_25px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(91,33,182,0.12)] sm:p-5"
          style={{
            background: 'rgba(255,255,255,0.95)',
            borderColor: 'rgba(var(--color-primary),0.14)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[rgb(var(--color-muted))]">Late</p>
              <p className="mt-4 text-[34px] font-black leading-none text-[rgb(var(--color-text))] sm:text-[38px]">{stats.late}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock3 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div
          className="rounded-[24px] border p-4 shadow-[0_10px_25px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(91,33,182,0.12)] sm:p-5"
          style={{
            background: 'rgba(255,255,255,0.95)',
            borderColor: 'rgba(var(--color-primary),0.14)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[rgb(var(--color-muted))]">Absent</p>
              <p className="mt-4 text-[34px] font-black leading-none text-[rgb(var(--color-text))] sm:text-[38px]">{stats.absent}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <UserX className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div
          className="rounded-[24px] border p-4 shadow-[0_10px_25px_rgba(15,23,42,0.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(91,33,182,0.12)] sm:p-5"
          style={{
            background: 'rgba(255,255,255,0.95)',
            borderColor: 'rgba(var(--color-primary),0.14)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[rgb(var(--color-muted))]">Total</p>
              <p className="mt-4 text-[34px] font-black leading-none text-[rgb(var(--color-text))] sm:text-[38px]">{stats.total}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>
      </section>

      <section className="card-3d overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-white/70 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{
                background: 'rgb(var(--color-primary-soft))',
                color: 'rgb(var(--color-primary))',
              }}
            >
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="title-text text-[18px]">Recent Activity</h2>
              <p className="text-[12px] text-[#6b7280]">Operations snapshot</p>
            </div>
          </div>
        </div>

        <div className="bg-[#f8fafc] px-5 py-10 sm:px-6">
          <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-[#6b7280] shadow-sm">
            <Activity className="mb-4 h-12 w-12 text-slate-200" />
            <p className="text-[14px] font-medium text-slate-500">No recent activity found today.</p>
            <p className="mt-1 text-[12px] text-slate-400">Start by marking attendance or importing records.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
