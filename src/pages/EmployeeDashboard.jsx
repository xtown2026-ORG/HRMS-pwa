import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarRange, Clock3, CheckCircle2, UserCheck, TimerReset, Bell, Briefcase } from "lucide-react";
import { attendanceApi, leaveApi } from "../services/attendance.api";
import { getStoredUser, persistStoredAuth } from "../utils/storage";
import api from "../services/api";

const today = new Date().toISOString().split("T")[0];
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];

const EmployeeDashboard = () => {
  const [user, setUser] = useState(getStoredUser());
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [attendanceRes, leavesRes] = await Promise.all([
        attendanceApi.getAttendance({ startDate: monthStart, endDate: today }),
        leaveApi.my(),
      ]);

      const attendanceRows = Array.isArray(attendanceRes?.data?.data?.attendance)
        ? attendanceRes.data.data.attendance
        : [];
      const myLeaves = Array.isArray(leavesRes?.data?.data) ? leavesRes.data.data : [];

      // Sync profile to get the latest name/details
      try {
        const profileRes = await api.get('/auth/profile');
        if (profileRes.data?.success) {
          const freshUser = profileRes.data.data;
          setUser(freshUser);
          persistStoredAuth({ user: freshUser });
        }
      } catch (err) {
        console.warn("Dashboard profile sync failed");
      }

      setAttendance(attendanceRows);
      setLeaves(myLeaves);
    } catch (error) {
      console.error("EMPLOYEE_DASHBOARD_ERROR:", error);
      setAttendance([]);
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const todayRecord = useMemo(() => attendance.find((item) => item.date === today) || null, [attendance]);
  
  const workingHours = useMemo(() => {
    if (!todayRecord?.check_in || !todayRecord?.check_out) return "--";
    const start = new Date(todayRecord.check_in);
    const end = new Date(todayRecord.check_out);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return "--";
    const minutes = Math.round((end - start) / 60000);
    const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mins = String(minutes % 60).padStart(2, "0");
    return `${hours}:${mins}`;
  }, [todayRecord]);

  const monthlySummary = useMemo(() => {
    let ot = 0;
    let od = 0;
    let present = 0;
    let absent = 0;

    attendance.forEach(day => {
      ot += Number(day.ot_hours || 0);
      if (day.status === "od") od++;
      if (day.status === "present" || day.status === "ot") present++;
      if (day.status === "absent") absent++;
      if (day.status === "hf") present += 0.5;
    });

    return { ot, od, present, absent };
  }, [attendance]);

  const summary = [
    { label: "Today status", value: todayRecord?.status ? todayRecord.status.toUpperCase() : "ABSENT", icon: CheckCircle2, tone: "emerald" },
    { label: "Check-in", value: todayRecord?.check_in ? new Date(todayRecord.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--", icon: Clock3, tone: "blue" },
    { label: "Check-out", value: todayRecord?.check_out ? new Date(todayRecord.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--", icon: UserCheck, tone: "violet" },
    { label: "Working hours", value: workingHours, icon: TimerReset, tone: "amber" },
  ];

  const payrollSummary = [
    { label: "Monthly OT", value: `${monthlySummary.ot} Hrs`, icon: TimerReset, iconColor: "text-violet-500" },
    { label: "On Duty (OD)", value: `${monthlySummary.od} Days`, icon: Briefcase, iconColor: "text-blue-500" },
    { label: "Present Days", value: `${monthlySummary.present} Days`, icon: UserCheck, iconColor: "text-emerald-500" },
    { label: "Absent Days", value: `${monthlySummary.absent} Days`, icon: Bell, iconColor: "text-rose-500" },
  ];

  return (
    <div className="layout-wrapper page-stack pb-24">
      {/* Header Panel */}
      <section className="card-3d overflow-hidden p-0">
        <div className="rounded-[28px] bg-[linear-gradient(135deg,rgb(var(--color-primary))_0%,rgb(var(--color-primary-hover))_100%)] px-6 py-7 text-white shadow-[0_25px_80px_rgba(0,0,0,0.16)] sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white">
                <Bell className="h-3.5 w-3.5" />
                Employee Panel
              </div>
              <h1 className="text-[30px] font-bold tracking-[-0.04em] sm:text-[34px]">
                Welcome, {
                  (user?.employeeInfo?.name 
                    ? `${user.employeeInfo.name} ${user.employeeInfo.surname || ''}`.trim() 
                    : user?.name || user?.username || 'Employee')
                }.
              </h1>
              <p className="max-w-xl text-sm leading-6 text-white/85">
                Your attendance, leave requests, profile and team communication in one focused workspace.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[520px]">
              {summary.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-[20px] border border-white/20 bg-white/15 p-3 backdrop-blur-xl">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/70">{item.label}</p>
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <p className="mt-2 text-[18px] font-bold text-white">{item.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Payroll Section */}
      <section className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="section-title">Payroll Details</p>
            <h2 className="title-text mt-1 text-[22px]">Monthly Summary</h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <CalendarRange className="h-4 w-4" />
            Current Month
          </div>
        </div>
        <div className="px-6 py-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {payrollSummary.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-[24px] border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-slate-50">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{item.label}</p>
                    <Icon className={`h-4 w-4 ${item.iconColor || "text-slate-400"}`} />
                  </div>
                  <p className="mt-2 text-[20px] font-bold text-slate-900">{item.value}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Attendance & Leave Section */}
      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <p className="section-title">Attendance</p>
              <h2 className="title-text mt-1 text-[22px]">Today&apos;s status</h2>
            </div>
            <div className="rounded-full bg-[rgb(var(--color-primary-soft))] px-3 py-1 text-xs font-semibold text-[rgb(var(--color-primary))]">
              {today}
            </div>
          </div>
          <div className="px-6 py-6">
            {loading ? (
              <div className="py-12 text-center text-sm text-[rgb(var(--color-muted))]">Loading attendance...</div>
            ) : todayRecord ? (
              <div className="rounded-[24px] border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Status</p>
                    <p className="mt-2 text-[20px] font-bold text-slate-900">{todayRecord.status?.toUpperCase() || "ABSENT"}</p>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-[rgb(var(--color-primary-soft))] text-[rgb(var(--color-primary))] flex items-center justify-center">
                    <CalendarRange className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Check-in</p>
                    <p className="mt-1 text-[16px] font-bold text-slate-900">{todayRecord.check_in ? new Date(todayRecord.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Check-out</p>
                    <p className="mt-1 text-[16px] font-bold text-slate-900">{todayRecord.check_out ? new Date(todayRecord.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No attendance record found for today.
              </div>
            )}
          </div>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <p className="section-title">Leave</p>
            <h2 className="title-text mt-1 text-[22px]">Recent requests</h2>
          </div>
          <div className="px-6 py-6">
            {leaves.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No leave requests yet.
              </div>
            ) : (
              <div className="space-y-3">
                {leaves.slice(0, 5).map((leave) => (
                  <div key={leave.id} className="rounded-[20px] border border-slate-100 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{leave.leave_type}</p>
                        <p className="mt-1 text-xs text-slate-500">{leave.from_date} to {leave.to_date}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold capitalize text-slate-600">
                        {leave.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default EmployeeDashboard;
