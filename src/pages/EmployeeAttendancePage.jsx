import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarRange, Clock3, Filter, Loader2, MapPin, TimerReset, Users } from "lucide-react";
import { attendanceApi } from "../services/attendance.api";

const today = new Date().toISOString().split("T")[0];
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];

const formatTime = (value) => {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const EmployeeAttendancePage = () => {
  const [fromDate, setFromDate] = useState(monthStart);
  const [toDate, setToDate] = useState(today);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await attendanceApi.getAttendance({ startDate: fromDate, endDate: toDate });
      const attendance = Array.isArray(res?.data?.data?.attendance) ? res.data.data.attendance : [];
      setRecords(attendance);
    } catch (error) {
      console.error("EMPLOYEE_ATTENDANCE_ERROR:", error);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleIntegrationChange = () => {
      fetchData();
    };

    window.addEventListener("integrationchange", handleIntegrationChange);
    return () => window.removeEventListener("integrationchange", handleIntegrationChange);
  }, [fetchData]);

  const todayRecord = useMemo(() => records.find((item) => item.date === today) || null, [records]);

  const summary = useMemo(() => {
    const present = records.filter((item) => item.status === "present" || item.status === "ot").length;
    const late = records.filter((item) => item.status === "late").length;
    const absent = records.filter((item) => item.status === "absent").length;
    const workingMinutes = records.reduce((total, item) => {
      if (!item.check_in || !item.check_out) return total;
      const start = new Date(item.check_in);
      const end = new Date(item.check_out);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return total;
      return total + Math.round((end - start) / 60000);
    }, 0);
    const hours = String(Math.floor(workingMinutes / 60)).padStart(2, "0");
    const mins = String(workingMinutes % 60).padStart(2, "0");

    return [
      { label: "Present", value: present, icon: Users },
      { label: "Late", value: late, icon: Clock3 },
      { label: "Absent", value: absent, icon: MapPin },
      { label: "Hours", value: workingMinutes > 0 ? `${hours}:${mins}` : "--", icon: TimerReset },
    ];
  }, [records]);

  return (
    <div className="layout-wrapper page-stack pb-24">
      <section className="card-3d overflow-hidden p-0">
        <div className="rounded-[28px] bg-[linear-gradient(135deg,rgb(var(--color-primary))_0%,rgb(var(--color-primary-hover))_100%)] px-6 py-7 text-white shadow-[0_25px_80px_rgba(0,0,0,0.16)] sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white">
                <CalendarRange className="h-3.5 w-3.5" />
                Attendance History
              </div>
              <h1 className="text-[30px] font-bold tracking-[-0.04em] sm:text-[34px]">
                Your attendance snapshot
              </h1>
              <p className="max-w-xl text-sm leading-6 text-white/85">
                Review your daily punches, monthly progress, and working hours from one focused view.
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

      <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="card p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <p className="section-title">Filters</p>
              <h2 className="title-text mt-1 text-[22px]">Date range</h2>
            </div>
            <Filter className="h-5 w-5 text-[rgb(var(--color-primary))]" />
          </div>
          <div className="space-y-4 px-6 py-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">From</label>
                <input type="date" className="input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">To</label>
                <input type="date" className="input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
            </div>
            <button
              type="button"
              onClick={fetchData}
              className="btn-primary btn-primary-solid w-full"
            >
              Apply Filter
            </button>
          </div>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <p className="section-title">Today</p>
              <h2 className="title-text mt-1 text-[22px]">Status</h2>
            </div>
            <div className="rounded-full bg-[rgb(var(--color-primary-soft))] px-3 py-1 text-xs font-semibold text-[rgb(var(--color-primary))]">
              {today}
            </div>
          </div>
          <div className="px-6 py-6">
            {loading ? (
              <div className="py-12 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[rgb(var(--color-primary))]" />
              </div>
            ) : todayRecord ? (
              <div className="rounded-[24px] border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Status</p>
                    <p className="mt-2 text-[20px] font-bold text-slate-900">{String(todayRecord.status || "absent").toUpperCase()}</p>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-[rgb(var(--color-primary-soft))] text-[rgb(var(--color-primary))] flex items-center justify-center">
                    <Clock3 className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Check-in</p>
                    <p className="mt-1 text-[16px] font-bold text-slate-900">{formatTime(todayRecord.check_in)}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Check-out</p>
                    <p className="mt-1 text-[16px] font-bold text-slate-900">{formatTime(todayRecord.check_out)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No attendance record found for the selected dates.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="section-title">Monthly View</p>
            <h2 className="title-text mt-1 text-[22px]">Attendance history</h2>
          </div>
          <div className="text-xs font-semibold text-[rgb(var(--color-muted))]">
            {records.length} records
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[rgb(var(--color-primary))]" />
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/80">
                  <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Date</th>
                  <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Check-in</th>
                  <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Check-out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-20 text-center text-sm text-slate-400">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  records.map((row) => (
                    <tr key={`${row.id}-${row.date}`} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{row.date}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-full bg-[rgb(var(--color-primary-soft))] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-primary))]">
                          {String(row.status || "absent").toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{formatTime(row.check_in)}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{formatTime(row.check_out)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};

export default EmployeeAttendancePage;
