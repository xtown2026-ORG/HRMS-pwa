import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  ArrowUpRight,
  CalendarRange,
  Clock3,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { attendanceApi, employeesApi } from '../services/attendance.api';
import { getStoredUser } from '../utils/storage';

const getLocalDate = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split('T')[0];
};
const today = getLocalDate();
const ROW_OPTIONS = [6, 10, 25, 50];

const statusStyles = {
  present: {
    chip: 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm',
    label: 'Present',
    border: 'border-l-emerald-500',
  },
  late: {
    chip: 'bg-amber-50 text-amber-700 border border-amber-200 shadow-sm',
    label: 'Late',
    border: 'border-l-amber-500',
  },
  absent: {
    chip: 'bg-rose-50 text-rose-700 border border-rose-200 shadow-sm',
    label: 'Absent',
    border: 'border-l-rose-500',
  },
  leave: {
    chip: 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-sm',
    label: 'Leave',
    border: 'border-l-indigo-500',
  },
  od: {
    chip: 'bg-sky-50 text-sky-700 border border-sky-200 shadow-sm',
    label: 'On Duty',
    border: 'border-l-sky-500',
  },
  ot: {
    chip: 'bg-violet-50 text-violet-700 border border-violet-200 shadow-sm',
    label: 'Overtime',
    border: 'border-l-violet-500',
  },
  hf: {
    chip: 'bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-sm',
    label: 'Half Day',
    border: 'border-l-cyan-500',
  },
};

const formatTime = (value) => {
  if (!value) return '--';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatTimeInput = (value) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getDisplayStatus = (record) => {
  if (record?.remarks === 'late') return 'late';
  return record?.status || 'absent';
};

const toDateTimeString = (date, time) => {
  if (!date || !time) return null;
  return `${date}T${time}:00`;
};

const AttendancePage = () => {
  const [employees, setEmployees] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [itemsPerPage, setItemsPerPage] = useState(6);

  const storedUser = getStoredUser();
  const isAdmin = String(storedUser?.role || '').toUpperCase() === 'ADMIN' || String(storedUser?.role || '').toUpperCase() === 'SUPERADMIN';

  const fetchData = useCallback(async () => {
    setIsLoading(true);

    try {
      const attendanceResponse = await attendanceApi.getAttendance({ startDate: today, endDate: today });
      const records = Array.isArray(attendanceResponse?.data?.data?.attendance)
        ? attendanceResponse.data.data.attendance
        : [];
      const employeesResponse = await employeesApi.list({ is_active: true, limit: 1000 });
      const empPayload = employeesResponse?.data?.data ?? {};
      let officialEmployees = [];
      
      if (Array.isArray(empPayload)) {
        const isOfficial = (item) => Boolean(item && (item.is_official === true || item.id || item.employee_code || item.user_id || item.synced));
        officialEmployees = empPayload.filter((item) => isOfficial(item));
        if (officialEmployees.length === 0) officialEmployees = empPayload;
      } else if (Array.isArray(empPayload.official)) {
        officialEmployees = empPayload.official;
      }

      const activeEmployees = officialEmployees.filter((employee) => employee?.status !== 'INACTIVE');
      
      const user = getStoredUser();
      const isEmployee = user?.role === 'EMPLOYEE' || user?.role === 'USER';
      const userEmployeeId = user?.employee_id;

      if (isEmployee && userEmployeeId) {
        // Find records matching either numeric ID or string user_code
        const filteredRecords = records.filter(r => String(r.employee_id) === String(userEmployeeId) || String(r.employee_id) === String(activeEmployees.find(e => String(e.id) === String(userEmployeeId))?.user_code));
        setAttendanceRecords(filteredRecords);
        const myEmployee = activeEmployees.find(e => String(e.id) === String(userEmployeeId));
        setEmployees(myEmployee ? [myEmployee] : []);
      } else {
        setAttendanceRecords(records);
        setEmployees(activeEmployees);
      }
    } catch (error) {
      console.error('ATTENDANCE_FETCH_ERROR:', error);
      toast.error(error?.response?.data?.message || 'Failed to load attendance records');
      setEmployees([]);
      setAttendanceRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleIntegrationChange = () => {
      fetchData();
    };

    window.addEventListener('integrationchange', handleIntegrationChange);
    
    // Auto-sync every minute for live data
    const intervalId = setInterval(() => {
      fetchData();
    }, 60000);

    return () => {
      window.removeEventListener('integrationchange', handleIntegrationChange);
      clearInterval(intervalId);
    };
  }, [fetchData]);

  const attendanceByEmployee = useMemo(() => {
    return attendanceRecords.reduce((acc, record) => {
      if (record?.employee_id) {
        acc[String(record.employee_id)] = record;
      }
      return acc;
    }, {});
  }, [attendanceRecords]);

  const displayRecords = useMemo(() => {
    let filtered = employees.map((employee) => {
      // Record could be matched by official ID or external user_code
      const entry = attendanceByEmployee[String(employee.id)] || attendanceByEmployee[String(employee.user_code)];
      const status = getDisplayStatus(entry);

      return {
        id: employee.id,
        name: employee?.name || 'Unnamed Employee',
        branch: employee?.unit?.unit_name || 'Branch N/A',
        status,
        time: formatTime(entry?.check_in),
        rawTime: entry?.check_in,
        checkOut: formatTime(entry?.check_out),
        employee,
      };
    });

    if (statusFilter !== 'ALL') {
      const filter = statusFilter.toLowerCase();
      if (filter === 'present') {
        filtered = filtered.filter(r => r.status === 'present' || r.status === 'ot');
      } else {
        filtered = filtered.filter(r => r.status === filter);
      }
    }

    const sorted = filtered.sort((a, b) => {
      const timeA = a.rawTime ? new Date(a.rawTime).getTime() : 0;
      const timeB = b.rawTime ? new Date(b.rawTime).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      const statusOrder = { present: 1, late: 1, ot: 1, absent: 2 };
      const orderA = statusOrder[a.status] || 99;
      const orderB = statusOrder[b.status] || 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    });

    if (!searchQuery.trim()) return sorted;

    const query = searchQuery.toLowerCase().trim();
    return sorted.filter((record) => 
      record.name.toLowerCase().includes(query) || 
      (record.employee?.employee_code || '').toLowerCase().includes(query) ||
      (record.employee?.user_code || '').toLowerCase().includes(query) ||
      String(record.employee?.id || '').includes(query)
    );
  }, [attendanceByEmployee, attendanceRecords, employees, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    const baseRecords = employees.map((employee) => ({
      status: getDisplayStatus(attendanceByEmployee[String(employee.id)] || attendanceByEmployee[String(employee.user_code)])
    }));

    const presentCount = baseRecords.filter((record) => record.status === 'present' || record.status === 'ot').length;
    const lateCount = baseRecords.filter((record) => record.status === 'late').length;
    const absentCount = baseRecords.filter((record) => record.status === 'absent').length;

    return [
      { label: 'Present', value: presentCount, key: 'PRESENT', accent: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', activeBg: 'bg-emerald-100', shadow: 'shadow-emerald-100' },
      { label: 'Late', value: lateCount, key: 'LATE', accent: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', activeBg: 'bg-amber-100', shadow: 'shadow-amber-100' },
      { label: 'Absent', value: absentCount, key: 'ABSENT', accent: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', activeBg: 'bg-rose-100', shadow: 'shadow-rose-100' },
      { label: 'Total', value: baseRecords.length, key: 'ALL', accent: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-200', activeBg: 'bg-indigo-100', shadow: 'shadow-indigo-100' },
    ];
  }, [attendanceByEmployee, employees]);

  const totalPages = Math.max(1, Math.ceil(displayRecords.length / itemsPerPage));
  const paginatedRecords = displayRecords.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [displayRecords.length]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  return (
    <div className="layout-wrapper page-stack w-full pb-24 hrms-clean-bg">
      <section className="relative w-full mb-8">
        <div className="relative space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div 
                  className="inline-flex items-center gap-2 rounded-full bg-white border shadow-sm px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: 'rgb(var(--color-primary))', borderColor: 'rgba(var(--color-primary), 0.15)' }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Biometric sync enabled
                </div>
                <div className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-600">
                  Auto-sync every minute
                </div>
              </div>

              <div>
                <h1 className="text-[32px] sm:text-[40px] font-extrabold tracking-tight text-gray-900 leading-tight">
                  Attendance
                </h1>
                <p className="text-[15px] font-medium text-slate-500 mt-1">Attendance is now sourced from biometric punches in real time.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.7fr_0.9fr] w-full items-start">
        <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 sm:p-6 w-full flex flex-col h-full">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 flex-wrap">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">Attendance Feed</p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 tracking-tight">Today&apos;s Entries</h2>
            </div>
              <div className="flex items-center gap-3 flex-wrap">
                {isAdmin && (
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-4 py-2 pl-10 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-transparent w-56"
                    />
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">Rows</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    className="border border-slate-200 bg-white rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-offset-1 cursor-pointer hover:border-slate-300 transition-all"
                  >
                    {ROW_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold shadow-sm border whitespace-nowrap"
                  style={{ backgroundColor: 'rgb(var(--color-primary-soft))', color: 'rgb(var(--color-primary))', borderColor: 'rgba(var(--color-primary), 0.1)' }}
                >
                  <Users className="h-4 w-4" />
                  {displayRecords.length} entries
                </div>
              </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-[rgb(var(--color-primary))]" />
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Syncing Attendance Feed...</p>
            </div>
          ) : !displayRecords.length ? (
            <div className="pt-6">
              <EmptyState title="No Attendance Records" desc="Biometric punches will populate attendance automatically as they arrive." icon={Users} />
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100">
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Employee Identity</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Branch Location</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Duty Status</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Check-in</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Check-out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {paginatedRecords.map((record, index) => {
                    const status = statusStyles[record.status] || statusStyles.absent;
                    return (
                      <tr 
                        key={record.id} 
                        className="group hover:bg-[rgb(var(--color-primary-soft),0.05)] transition-all duration-300 animate-reveal"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <td className="px-6 py-5 text-[11px] font-black text-gray-300 group-hover:text-[rgb(var(--color-primary))] transition-colors text-center">
                          {String((currentPage - 1) * itemsPerPage + index + 1).padStart(2, '0')}
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            {(() => {
                              const profileImg = record.employee?.profile_image || record.profile_image;
                              const imgSrc = profileImg ? (profileImg.startsWith('http') ? profileImg : (profileImg.startsWith('/') ? profileImg : `/${profileImg}`)) : '';
                              return imgSrc ? (
                                <img 
                                  src={imgSrc} 
                                  alt={record.name}
                                  className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-slate-200"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'flex';
                                  }}
                                />
                              ) : null;
                            })()}
                            <div 
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 text-[10px] font-black shadow-sm ring-1 ring-white/50"
                              style={{ display: (record.employee?.profile_image || record.profile_image) ? 'none' : 'flex' }}
                            >
                              {record.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none" title={record.name}>{record.name}</p>
                              <p className="mt-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest truncate">
                                {record.employee?.employee_code || 'N/A'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2 text-[12px] font-bold text-gray-600">
                            <MapPin className="h-3.5 w-3.5 opacity-40" />
                            <span className="truncate" title={record.branch}>{record.branch}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all duration-200 ${status.chip}`}>
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="inline-flex items-center gap-2 text-[12px] font-black text-gray-700 bg-gray-50/50 px-3 py-1.5 rounded-lg border border-gray-100/50">
                            <Clock3 className="h-3.5 w-3.5 opacity-50" style={{ color: 'rgb(var(--color-primary))' }} />
                            {record.time}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="inline-flex items-center gap-2 text-[12px] font-black text-gray-700 bg-gray-50/50 px-3 py-1.5 rounded-lg border border-gray-100/50">
                            <Clock3 className="h-3.5 w-3.5 opacity-50" style={{ color: 'rgb(var(--color-primary))' }} />
                            {record.checkOut}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination bar */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 mt-2 flex-wrap gap-3">
              <p className="text-xs font-semibold text-slate-400">
                Page {currentPage} of {totalPages} &nbsp;·&nbsp; {displayRecords.length} records
              </p>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>

        <aside className="space-y-6 w-full flex flex-col sticky top-6 self-start">
          <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-6 w-full">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">Summary</p>
                <h3 className="mt-1 text-xl font-extrabold text-slate-900 tracking-tight">Daily Overview</h3>
              </div>
              <div 
                className="rounded-xl border p-3 shadow-sm"
                style={{ backgroundColor: 'rgb(var(--color-primary-soft))', color: 'rgb(var(--color-primary))', borderColor: 'rgba(var(--color-primary), 0.1)' }}
              >
                <CalendarRange className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              {summary.map((item) => (
                <div
                  key={item.label}
                  onClick={() => setStatusFilter(item.key)}
                  className={`group relative overflow-hidden rounded-[20px] p-5 cursor-pointer transition-all duration-300 ease-out border-2 ${
                    statusFilter === item.key 
                      ? `${item.border} ${item.activeBg} ${item.shadow} shadow-lg scale-[1.02]` 
                      : `border-slate-100 bg-white hover:border-slate-200 hover:shadow-md ${item.bg}`
                  }`}
                >
                  <p className={`text-[11px] font-black uppercase tracking-[0.1em] transition-colors ${statusFilter === item.key ? item.accent : 'text-slate-500'}`}>{item.label}</p>
                  <p className={`mt-2 text-3xl font-black tracking-tight transition-colors ${statusFilter === item.key ? item.accent : 'text-slate-900'}`}>{item.value}</p>
                  
                  <div className={`absolute -bottom-4 -right-4 w-16 h-16 rounded-full opacity-20 blur-xl transition-colors ${statusFilter === item.key ? item.bg.replace('bg-', 'bg-') : 'bg-transparent'}`} />
                </div>
              ))}
            </div>
          </div>

          <div 
            className="rounded-[24px] shadow-lg p-6 w-full text-white relative overflow-hidden"
            style={{ 
              background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
              boxShadow: '0 20px 40px rgba(var(--color-primary), 0.15)',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full blur-xl -ml-10 -mb-10 pointer-events-none" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.15em] text-white/70">Action Center</p>
                  <h3 className="mt-1 text-xl font-extrabold text-white tracking-tight">Attendance Control</h3>
                </div>
                <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur-sm border border-white/10">
                  <ArrowUpRight className="h-5 w-5 text-white/80" />
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-black/15 backdrop-blur-md border border-white/10 p-5 w-full">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <p className="text-[14px] font-bold text-white">Live Automation Active</p>
                </div>
                <p className="text-[13px] leading-relaxed text-white/80 font-medium">
                  Biometric punches are synced automatically every minute. Manual attendance entry has been disabled to ensure data integrity.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
};

export default AttendancePage;
