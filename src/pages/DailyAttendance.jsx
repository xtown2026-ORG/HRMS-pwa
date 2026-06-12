import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Search, Download, Check, X, AlertTriangle, Loader2, Calendar, Filter as FilterIcon, 
  ChevronDown, Clock, Briefcase, MinusCircle, Settings, User as UserIcon, 
  ArrowRight, Info, Edit2, ShieldCheck, MapPin, Smartphone, AlertCircle, Zap, Shield
} from 'lucide-react';
import { attendanceApi, employeesApi, masterApi, payrollApi } from '../services/attendance.api';
import Pagination from '../components/Pagination';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getStoredUser } from '../utils/storage';

// --- STYLING CONSTANTS ---
const STATUS_CONFIG = {
  present: { color: '#10b981', icon: Check, label: 'Present' },
  absent: { color: '#ef4444', icon: X, label: 'Absent' },
  late: { color: '#f59e0b', icon: Clock, label: 'Late' },
  leave: { color: '#3b82f6', icon: AlertTriangle, label: 'Leave' },
  hf: { color: '#eab308', icon: MinusCircle, label: 'Half Day' },
  od: { color: '#0ea5e9', icon: Briefcase, label: 'On Duty' },
  ot: { color: '#8b5cf6', icon: Settings, label: 'Overtime' },
  missing: { color: '#f59e0b', icon: AlertCircle, label: 'Missing Punch' },
  future: { color: '#94a3b8', icon: Calendar, label: 'Future' },
};

// --- HELPERS ---
const formatTime = (timeStr) => {
  if (!timeStr) return '--:--';
  try {
    const date = new Date(timeStr);
    if (isNaN(date.getTime())) return '--:--';
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: false 
    });
  } catch (e) {
    return '--:--';
  }
};

const calculateDuration = (start, end) => {
  if (!start || !end) return '0h';
  const diff = new Date(end) - new Date(start);
  if (diff <= 0) return '0h';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}h ${minutes}m`;
};

// --- MEMOIZED COMPONENTS ---
const CompactAttendanceCell = React.memo(({ log, dateStr, isFuture, onClick, isAdmin, isToday, isWeekend }) => {
  const status = isFuture ? 'future' : (log?.status || 'absent');
  const isLate = log?.is_late || log?.remarks === 'late';
  const isMissing = !isFuture && log?.status === 'present' && (!log?.check_in || !log?.check_out);
  
  let displayStatus = status;
  if (isLate && status === 'present') displayStatus = 'late';
  if (isMissing) displayStatus = 'missing';

  const config = STATUS_CONFIG[displayStatus] || STATUS_CONFIG.absent;
  const Icon = config.icon;

  // Premium Background Logic
  let bgColor = 'bg-white';
  let inlineStyle = {};
  if (isFuture) bgColor = 'bg-slate-50/40';
  else if (isToday) inlineStyle = { backgroundColor: 'rgba(var(--color-primary), 0.05)' };
  else if (isWeekend) bgColor = 'bg-slate-50/50';
  else if (!log) bgColor = 'bg-slate-50/20';
  return (
    <div 
      className={`w-full h-full text-center relative group transition-colors duration-200 
        ${!isFuture ? 'cursor-pointer' : 'cursor-default'}
        ${bgColor}`}
      onClick={() => !isFuture && onClick()}
      style={{ minHeight: '64px', minWidth: '55px', ...inlineStyle }}
    >
      {/* Interaction Highlight Border */}
      {!isFuture && (
        <div 
          className="absolute inset-0 border border-transparent transition-all pointer-events-none"
          style={{ borderColor: 'transparent' }}
        ></div>
      )}

      <div className="flex flex-col items-center justify-center w-full h-full py-1.5 px-0.5 relative z-10 gap-1">
        {/* Status Indicator */}
        <div className="relative">
          {displayStatus === 'absent' ? (
             <div className="w-5 h-5 rounded-full bg-red-50 flex items-center justify-center border border-red-100 shadow-sm transition-transform group-hover:scale-110">
               <span className="text-[9px] font-black text-red-500 leading-none">A</span>
             </div>
          ) : displayStatus === 'ot' ? (
             <div className="w-5 h-5 rounded-full bg-violet-50 flex items-center justify-center border border-violet-100 shadow-sm transition-transform group-hover:scale-110">
               <span className="text-[8px] font-black text-violet-600 leading-none">OT</span>
             </div>
          ) : isFuture ? (
             <Calendar size={12} className="text-slate-200" />
          ) : (
             <div className="relative flex items-center justify-center">
               <div className="absolute inset-0 blur-md opacity-20 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: config.color }}></div>
               <Icon size={13} strokeWidth={3} style={{ color: config.color }} className="relative drop-shadow-sm transition-transform group-hover:scale-110" />
             </div>
          )}
        </div>

        {/* Timings & OT Grouped */}
        <div className="flex flex-col items-center gap-0.5 min-h-[22px] justify-center">
          {!isFuture && (log?.check_in || log?.check_out) && (
            <div className="flex flex-col items-center leading-none hidden sm:flex">
              <span className="text-[8px] font-black text-slate-700 tracking-tighter">
                {formatTime(log.check_in)}
              </span>
              <span className="text-[8px] font-medium text-slate-400 tracking-tighter">
                {formatTime(log.check_out)}
              </span>
            </div>
          )}

          {/* OT Badge - Ultra Compact */}
          {log?.ot_hours > 0 && (
            <div className="mt-0.5 relative group/ot scale-90 origin-center">
              <div className="relative bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-[7px] font-black px-1.5 py-0.5 rounded-full flex items-center shadow-sm border border-white/10 transition-all group-hover/ot:shadow-md">
                <span>{log.ot_hours}h</span>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Minimal OT Indicator */}
        <div className="sm:hidden mt-auto">
           {log?.ot_hours > 0 && <div className="w-1.5 h-1.5 bg-violet-500 rounded-full shadow-[0_0_8px_rgba(139,92,246,0.4)]"></div>}
        </div>
      </div>

      {/* Manual Indicator */}
      {log?.source === 'MANUAL' && (
        <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-orange-400 rounded-full ring-1 ring-white"></div>
      )}
    </div>
  );
});

const AttendanceDetailDrawer = ({ isOpen, onClose, data, onEdit, isAdmin }) => {
  if (!data) return null;
  const { emp, log, dateStr } = data;
  const status = log?.status || 'absent';
  const isLate = log?.is_late || log?.remarks === 'late';
  const isMissing = status === 'present' && (!log?.check_in || !log?.check_out);
  
  let displayStatus = status;
  if (isLate && status === 'present') displayStatus = 'late';
  if (isMissing) displayStatus = 'missing';
  
  const config = STATUS_CONFIG[displayStatus] || STATUS_CONFIG.absent;
  const Icon = config.icon;

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-[130] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className={`fixed top-0 right-0 h-full bg-white/90 backdrop-blur-xl shadow-[-20px_0_50px_rgba(0,0,0,0.15)] z-[140] transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1) w-full max-w-[500px] flex flex-col border-l border-white/50 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        {/* Header with Subtle Gradient */}
        <div className="p-8 border-b border-slate-100/50 flex items-center justify-between bg-white/20">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-white rounded-2xl shadow-[0_10px_20px_-5px_rgba(0,0,0,0.1)] border border-slate-100 flex items-center justify-center text-slate-300 relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <UserIcon size={28} className="relative z-10" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight leading-tight">{emp.name}</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">{emp.employee_code || '-'} • <span className="text-indigo-500">{emp.unit?.unit_name || 'Head Office'}</span></p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 hover:shadow-inner rounded-xl text-slate-400 hover:text-slate-900 transition-all active:scale-90"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar relative">
          
          {/* Section 1: Summary Cards */}
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between px-1">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Attendance Summary</h4>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                <Calendar size={10} className="text-indigo-500" />
                <span className="text-[10px] font-black text-indigo-600 uppercase">
                  {new Date(dateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-3xl bg-white border border-slate-100 shadow-[0_4px_20px_-5px_rgba(0,0,0,0.05)] group hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 group-hover:scale-110 transition-transform" style={{ color: config.color }}>
                    <Icon size={18} />
                  </div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                </div>
                <p className="text-base font-black tracking-tight" style={{ color: config.color }}>{config.label}</p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-100 shadow-[0_4px_20px_-5px_rgba(0,0,0,0.05)] group hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 group-hover:scale-110 transition-transform">
                    <Clock size={18} className="text-indigo-500" />
                  </div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Working Hrs</span>
                </div>
                <p className="text-base font-black text-slate-800 tracking-tight">{calculateDuration(log?.check_in, log?.check_out)}</p>
              </div>
            </div>

            {/* Premium Overtime Insights Card */}
            {log?.ot_hours > 0 && (
              <div className="p-6 rounded-[32px] bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-700 text-white shadow-2xl shadow-indigo-200/50 relative overflow-hidden group animate-in zoom-in-95 duration-500">
                {/* Background Aesthetics */}
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 blur-[80px] rounded-full -translate-y-20 translate-x-10"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-violet-400/20 blur-[60px] rounded-full translate-y-10 -translate-x-10"></div>
                
                <div className="flex items-center justify-between mb-8 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 backdrop-blur-md shadow-inner">
                      <span className="text-lg font-black text-violet-200">OT</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/60">Overtime Insights</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className={`w-2 h-2 rounded-full ${log?.ot_status === 'APPROVED' ? 'bg-green-400 shadow-[0_0_8px_#4ade80]' : 'bg-amber-400'}`} />
                        <span className="text-xs font-bold">{log?.ot_status || 'PENDING'}</span>
                      </div>
                    </div>
                  </div>
                  {log?.ot_status === 'APPROVED' && (
                    <div className="p-2 bg-green-400/20 rounded-xl border border-green-400/30">
                      <ShieldCheck size={18} className="text-green-400" />
                    </div>
                  )}
                </div>
                
                <div className="flex items-end justify-between relative z-10 px-2">
                  <div>
                    <p className="text-[9px] font-black text-white/50 uppercase tracking-widest mb-1">Extra Hours Gained</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-black tracking-tighter">+{log.ot_hours}</span>
                      <span className="text-xl font-bold text-white/60">hrs</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 rounded-full border border-white/10 backdrop-blur-sm mb-2">
                      {log?.ot_source === 'MANUAL' ? <Settings size={10} /> : <Clock size={10} />}
                      <span className="text-[9px] font-black uppercase">{log?.ot_source || 'AUTO'} SOURCE</span>
                    </div>
                    <p className="text-[10px] font-medium text-white/40 italic">System Verified</p>
                  </div>
                </div>
              </div>
            )}

            {/* Timings Card */}
            <div className="p-6 rounded-3xl bg-[#0f172a] text-white shadow-2xl shadow-indigo-100/50 relative overflow-hidden group">
              {/* Background Accent */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-indigo-500/20 transition-all"></div>
              
              <div className="flex items-center justify-between mb-8 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 backdrop-blur-md">
                    <Clock size={18} className="text-indigo-300" />
                  </div>
                  <span className="text-xs font-black tracking-widest uppercase">Punch Timings</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between px-4 relative z-10">
                <div className="flex-1">
                  <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-2">In Time</p>
                  <p className="text-3xl font-black tracking-tighter tabular-nums">{formatTime(log?.check_in)}</p>
                </div>
                <div className="flex flex-col items-center gap-1 opacity-20">
                  <ArrowRight size={24} className="text-indigo-400" />
                </div>
                <div className="flex-1 text-right">
                  <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-2">Out Time</p>
                  <p className="text-3xl font-black tracking-tighter tabular-nums">{formatTime(log?.check_out)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Shift Details */}
          <div className="space-y-4">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Shift Information</h4>
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Shift Name</span>
                <span className="font-bold text-slate-800">{emp.shiftType?.name || 'Standard Shift'}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Shift Timing</span>
                <span className="font-bold text-slate-800">{emp.shiftType?.start_time || '09:00 AM'} - {emp.shiftType?.end_time || '06:00 PM'}</span>
              </div>
              {isLate && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Late By</span>
                  <span className="font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">Detected</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Audit & Remarks */}
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Audit & Source</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-3xl border border-slate-100 bg-white group hover:border-indigo-200 transition-colors">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Entry Source</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center">
                    {log?.source === 'DEVICE' ? <Smartphone size={14} className="text-blue-500" /> : <ShieldCheck size={14} className="text-indigo-500" />}
                  </div>
                  <span className="text-xs font-black text-slate-700">{log?.source || 'SYSTEM'}</span>
                </div>
              </div>
              <div className="p-4 rounded-3xl border border-slate-100 bg-white group hover:border-indigo-200 transition-colors">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">OT Approval</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center">
                    <div className={`w-2.5 h-2.5 rounded-full shadow-sm ${log?.ot_status === 'APPROVED' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                  </div>
                  <span className="text-xs font-black text-slate-700">{log?.ot_status || 'NONE'}</span>
                </div>
              </div>
            </div>
            
            {(log?.remarks || log?.reason_code) && (
              <div className="p-5 rounded-3xl bg-slate-50 border border-slate-100 relative overflow-hidden group">
                 <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500/20"></div>
                 {log?.remarks && (
                   <div className="mb-4">
                     <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                       <Info size={10} />
                       System Remarks
                     </p>
                     <p className="text-xs text-slate-600 font-medium italic leading-relaxed">"{log.remarks}"</p>
                   </div>
                 )}
                 {log?.reason_code && (
                   <div className="pt-4 border-t border-slate-200/50">
                     <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-2">Manual Correction Reason</p>
                     <p className="text-xs text-indigo-900 font-black">{log.reason_code}</p>
                     {log.comment && <p className="text-[10px] text-indigo-600/70 mt-1.5 font-medium leading-relaxed">{log.comment}</p>}
                   </div>
                 )}
              </div>
            )}
          </div>

        </div>

        {/* Footer Actions */}
        {isAdmin && (
          <div className="p-8 border-t border-slate-100 bg-white/80 backdrop-blur-md flex items-center gap-4">
            <button 
              onClick={() => onEdit()}
              className="flex-1 bg-white border border-slate-200 text-slate-700 h-14 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-600 transition-all active:scale-95 shadow-sm group"
            >
              <Edit2 size={16} className="group-hover:rotate-12 transition-transform" />
              Edit Attendance
            </button>
            <button 
              className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all active:scale-95 shadow-xl shadow-indigo-200 group"
              title="Lock Record"
            >
              <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />
            </button>
          </div>
        )}
      </div>
    </>
  );
};

const ITEMS_PER_PAGE = 25;

const DailyAttendance = () => {
  const user = getStoredUser();
  const role = String(user?.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN' || role === 'SUPERADMIN';

  const getLocalDate = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().split('T')[0];
  };

  const [filterMode, setFilterMode] = useState('monthly'); // 'monthly', 'yearly', 'range', 'daily'
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [startDate, setStartDate] = useState(getLocalDate().substring(0, 8) + '01');
  const [endDate, setEndDate] = useState(getLocalDate());
  const [singleDate, setSingleDate] = useState(getLocalDate());
  
  const [employees, setEmployees] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [editingCell, setEditingCell] = useState(null); // { employeeId, date, currentStatus, empName, unitId, log }
  const [selectedCellDetail, setSelectedCellDetail] = useState(null); // { emp, log, dateStr }
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('present');
  const [reasonCode, setReasonCode] = useState('');
  const [comment, setComment] = useState('');
  const [otHours, setOtHours] = useState('0');
  const [savingStatus, setSavingStatus] = useState(false);
  const scrollContainerRef = useRef(null);
  const activeFetchKeyRef = useRef('');
  const [scrolledX, setScrolledX] = useState(0);

  const handleScroll = (e) => {
    setScrolledX(e.target.scrollLeft);
  };

  const REASON_CODES = [
    { value: "DEVICE_ISSUE", label: "Device Issue" },
    { value: "MISSED_PUNCH", label: "Missed Punch" },
    { value: "ON_DUTY", label: "On-Duty" },
    { value: "SYSTEM_ERROR", label: "System Error" },
    { value: "OVERTIME_APPROVAL", label: "Overtime Approval" }
  ];

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const years = [2024, 2025, 2026, 2027];

  const activeRange = useMemo(() => {
    if (filterMode === 'monthly') {
      const start = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      return { start, end: `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${lastDay}` };
    }
    if (filterMode === 'yearly') {
      return { start: `${selectedYear}-01-01`, end: `${selectedYear}-12-31` };
    }
    if (filterMode === 'daily') {
      return { start: singleDate, end: singleDate };
    }
    return { start: startDate, end: endDate };
  }, [filterMode, selectedMonth, selectedYear, startDate, endDate, singleDate]);

  const daysInRange = useMemo(() => {
    const start = new Date(activeRange.start);
    const end = new Date(activeRange.end);
    const days = [];
    let current = new Date(start);
    let count = 0;
    const maxDays = filterMode === 'yearly' ? 366 : 32; // Limit to 32 unless yearly
    while (current <= end && count < maxDays) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
      count++;
    }
    return days;
  }, [activeRange, filterMode]);

  const fetchData = useCallback(async () => {
    const fetchKey = `${activeRange.start}:${activeRange.end}`;
    if (activeFetchKeyRef.current === fetchKey) return;
    activeFetchKeyRef.current = fetchKey;
    setIsLoading(true);
    try {
      const [eRes, aRes] = await Promise.all([
        employeesApi.list({ limit: 1000 }),
        attendanceApi.getAttendance({ startDate: activeRange.start, endDate: activeRange.end })
      ]);

      if (eRes?.data?.success) {
        const empPayload = eRes.data?.data ?? {};
        let emps = Array.isArray(empPayload) ? empPayload : Array.isArray(empPayload.official) ? empPayload.official : [];
        
        const user = getStoredUser();
        const isEmployee = user?.role === 'EMPLOYEE' || user?.role === 'USER';
        const userEmployeeId = user?.employee_id;

        if (isEmployee && userEmployeeId) {
          emps = emps.filter(e => String(e.id) === String(userEmployeeId));
        }

        let activeEmps = emps.filter(e => String(e.status || '').toUpperCase() !== 'INACTIVE');
        setEmployees(activeEmps);
      }
      
      if (aRes?.data?.success) {
        setAttendanceRecords(aRes.data.data?.attendance || []);
      }
    } catch (err) {
      toast.error("Data sync failed");
    } finally {
      if (activeFetchKeyRef.current === fetchKey) activeFetchKeyRef.current = '';
      setIsLoading(false);
    }
  }, [activeRange]);

  useEffect(() => {
    fetchData();
    // Reset scroll to start when date range or filters change (with slight delay for layout stability)
    const timer = setTimeout(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollLeft = 0;
        setScrolledX(0);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const filteredData = useMemo(() => {
    const term = search.toLowerCase().trim();
    return employees.filter(emp => {
      return term === '' || 
             String(emp.employee_code || '').toLowerCase().includes(term) || 
             String(emp.user_code || '').toLowerCase().includes(term) ||
             String(emp.id || '').includes(term) ||
             String(emp.name || '').toLowerCase().includes(term);
    });
  }, [employees, search]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredData.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF('landscape');
      doc.setFontSize(14);
      doc.text(`Attendance Report: ${activeRange.start} - ${activeRange.end}`, 14, 15);
      const tableHeaders = ['ID', 'Name', ...daysInRange.map(d => `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`), 'Total'];
      const tableBody = filteredData.map(emp => {
        const empLogs = attendanceRecords.filter(r => String(r.employee_id || r.employeeId || '') === String(emp.id));
        let presentCount = 0;
        const row = [emp.employee_code || '-', emp.name];
        daysInRange.forEach(date => {
          const dStr = date.toISOString().split('T')[0];
          const log = empLogs.find(l => l.date === dStr);
          const status = log?.status || 'absent';
          let symbol = 'A';
          if (status === 'present') symbol = 'P';
          else if (status === 'ot') symbol = 'OT';
          else if (status === 'od') symbol = 'OD';
          else if (status === 'hf') symbol = 'HF';
          else if (status === 'leave') symbol = 'L';
          
          if (status === 'present' || status === 'ot' || status === 'od') presentCount += 1;
          else if (status === 'hf') presentCount += 0.5;
          
          row.push(symbol);
        });
        row.push(presentCount);
        return row;
      });
      autoTable(doc, { head: [tableHeaders], body: tableBody, theme: 'grid', styles: { fontSize: 4 }, headStyles: { fillColor: [68, 114, 196] } });
      doc.save(`Attendance_Export.pdf`);
    } catch (err) {
      toast.error("Export failed");
    }
  };

  const handleCellClick = useCallback((emp, dateStr, log) => {
    setSelectedCellDetail({ emp, log, dateStr });
    setIsDrawerOpen(true);
  }, []);

  const openEditModal = () => {
    if (!selectedCellDetail || !isAdmin) return;
    const { emp, log, dateStr } = selectedCellDetail;
    
    setEditingCell({
      employeeId: emp.id,
      empName: emp.name,
      unitId: emp.unit_id,
      date: dateStr,
      currentStatus: log?.status || 'absent',
      log: log
    });
    setNewStatus(log?.status || 'absent');
    setReasonCode(log?.reason_code || '');
    setComment(log?.comment || '');
    setOtHours(log?.ot_hours || '0');
    setIsDrawerOpen(false); // Close drawer when editing
  };

  const handleSaveStatus = async () => {
    if (!editingCell) return;
    if (!reasonCode) {
      toast.error("Please select a reason for manual update");
      setSavingStatus(false);
      return;
    }
    if (newStatus === 'ot' && reasonCode !== 'OVERTIME_APPROVAL') {
      toast.error("Manual OT requires OVERTIME_APPROVAL reason");
      setSavingStatus(false);
      return;
    }
    try {
      await attendanceApi.markAttendance({
        employeeId: editingCell.employeeId,
        date: editingCell.date,
        status: newStatus,
        unitId: editingCell.unitId,
        reason_code: reasonCode,
        comment: comment || '',
        otHours: otHours,
        checkIn: null, 
        checkOut: null
      });
      
      toast.success("Attendance status updated");
      
      // Optimitically update local state
      setAttendanceRecords(prev => {
        const existingIdx = prev.findIndex(r => String(r.employee_id || r.employeeId) === String(editingCell.employeeId) && r.date === editingCell.date);
        if (existingIdx >= 0) {
          const newArr = [...prev];
          newArr[existingIdx] = { 
            ...newArr[existingIdx], 
            status: newStatus, 
            source: 'MANUAL',
            reason_code: reasonCode,
            comment: comment 
          };
          return newArr;
        } else {
          return [...prev, { 
            employee_id: editingCell.employeeId, 
            date: editingCell.date, 
            status: newStatus, 
            source: 'MANUAL',
            reason_code: reasonCode,
            comment: comment 
          }];
        }
      });
      
      setEditingCell(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6f9] p-0 sm:p-2 font-sans text-slate-700">
      <div className="max-w-full mx-auto bg-white border border-slate-300 shadow-2xl rounded-2xl overflow-hidden flex flex-col" style={{ minHeight: '100vh' }}>
        
        {/* ===== STICKY HEADER (Fixed at top) ===== */}
        <div className="sticky top-0 z-[65] shadow-sm flex-shrink-0">
          {/* Flat Header */}
          <div 
            className="text-white py-5 px-8 flex items-center justify-between shadow-lg relative overflow-hidden"
            style={{ backgroundColor: 'rgb(var(--color-primary))' }}
          >
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
            
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-11 h-11 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/30 shadow-inner group transition-transform hover:rotate-3">
                <Calendar className="text-white" size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-black uppercase tracking-tighter leading-none">Daily Attendance</h1>
                <p className="text-[10px] font-bold text-white/60 uppercase tracking-[0.2em] mt-1">Audit & Compliance Matrix</p>
              </div>
            </div>
            
            <button 
              onClick={handleExportPDF}
              className="group relative border border-white/30 bg-white/10 hover:bg-white text-white px-6 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all duration-300 rounded-xl overflow-hidden flex items-center gap-2 shadow-lg active:scale-95"
              style={{ '--tw-shadow-color': 'rgba(var(--color-primary), 0.2)' }}
            >
              <Download size={14} className="group-hover:scale-110 transition-transform" />
              <span className="group-hover:text-[rgb(var(--color-primary))] transition-colors">Export Analytics</span>
            </button>
          </div>

          {/* Dynamic Filter Section */}
          <div className="bg-white border-b border-slate-200 px-8 py-5 space-y-4">
            <div className="flex items-center justify-between gap-6 flex-wrap">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Filter Mode</span>
                <select 
                  value={filterMode}
                  onChange={(e) => { setFilterMode(e.target.value); setCurrentPage(1); }}
                  className="bg-white border border-slate-300 rounded-lg px-4 py-2.5 text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"
                  style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                >
                  <option value="monthly">📅 Month Wise</option>
                  <option value="yearly">📆 Year Wise</option>
                  <option value="range">📊 Date Range</option>
                  <option value="daily">📌 Single Date</option>
                </select>
              </div>

              {isAdmin && (
                <div className="relative">
                  <input
                    type="text"
                    placeholder="🔍 Search employee name or ID..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="px-5 py-2.5 pl-12 rounded-lg border border-slate-300 bg-white text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400 w-72"
                    style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                  />
                  <Search className="absolute left-4 top-3 h-4 w-4 text-slate-400" />
                </div>
              )}
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              {filterMode === 'monthly' && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Month</span>
                    <select 
                      value={selectedMonth}
                      onChange={(e) => { setSelectedMonth(parseInt(e.target.value)); setCurrentPage(1); }}
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"
                    >
                      {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Year</span>
                    <select 
                      value={selectedYear}
                      onChange={(e) => { setSelectedYear(parseInt(e.target.value)); setCurrentPage(1); }}
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"
                    >
                      {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                </>
              )}

              {filterMode === 'yearly' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Year</span>
                  <select 
                    value={selectedYear}
                    onChange={(e) => { setSelectedYear(parseInt(e.target.value)); setCurrentPage(1); }}
                    className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"
                  >
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              )}

              {filterMode === 'range' && (
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">From</span>
                    <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"/>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">To</span>
                    <input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"/>
                  </div>
                </div>
              )}

              {filterMode === 'daily' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Date</span>
                  <input type="date" value={singleDate} onChange={(e) => { setSingleDate(e.target.value); setCurrentPage(1); }} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all hover:border-slate-400"/>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== MAIN CONTENT AREA ===== */}
        <div className="flex-1 min-w-0 p-4 bg-[#f3f6f9]">

          {/* LEFT: Scrollable Matrix Area */}
          <div
            className="min-w-0 max-w-full flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm relative"
            style={{ height: 'calc(100vh - 280px)', minHeight: '420px' }}
          >
            {isLoading && (
              <div className="absolute inset-0 bg-white/70 z-40 flex items-center justify-center rounded-xl">
                <Loader2 className="animate-spin" style={{ color: 'rgb(var(--color-primary))' }} size={32} />
              </div>
            )}

            {/* Horizontal + Vertical scroll container — table header sticky is scoped here */}
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-x-auto overflow-y-auto"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {/* Inner content — grows as wide as needed */}
              <div className="inline-flex flex-col min-w-full">

                {/* ── Header Row ── */}
                <div className="flex sticky top-0 z-20 h-[90px] bg-slate-50 border-b border-slate-200">
                  {/* Top-left corner: highest z-index */}
                  <div className={`sticky left-0 z-30 w-[250px] min-w-[250px] bg-slate-50 border-r border-slate-200 flex items-center px-6 transition-shadow duration-300 ${scrolledX > 10 ? 'shadow-[10px_0_15px_-10px_rgba(0,0,0,0.15)]' : ''}`}>
                    <span className="font-black text-slate-500 uppercase tracking-wider text-[11px]">Personnel Name</span>
                  </div>

                  {/* Day columns */}
                  <div className="flex bg-slate-50">
                    {daysInRange.map((date, i) => {
                      const isToday = date.toISOString().split('T')[0] === getLocalDate();
                      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                      return (
                        <div
                          key={i}
                          className={`w-[55px] min-w-[55px] border-r border-slate-200 flex flex-col items-center justify-end pb-4 transition-colors ${isToday ? 'bg-indigo-50/20' : isWeekend ? 'bg-slate-50/50' : 'bg-transparent'}`}
                          style={isToday ? { borderBottom: '3px solid rgb(var(--color-primary))' } : {}}
                        >
                          <span
                            className={`[writing-mode:vertical-rl] rotate-180 font-black whitespace-nowrap text-[9px] leading-none tracking-tight ${isToday ? '' : 'text-slate-400'}`}
                            style={isToday ? { color: 'rgb(var(--color-primary))' } : {}}
                          >
                            {date.getDate()} {date.toLocaleString('default', { month: 'short' }).toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Total header — sticky right */}
                  <div
                    className={`sticky right-0 z-30 w-[80px] min-w-[80px] border-l border-slate-300 px-3 flex items-center justify-center font-black text-white bg-slate-50 transition-shadow duration-300 ${scrolledX < (scrollContainerRef.current?.scrollWidth - scrollContainerRef.current?.clientWidth - 10) ? 'shadow-[-15px_0_20px_-10px_rgba(0,0,0,0.15)]' : ''}`}
                    style={{ background: 'rgb(var(--color-primary))' }}
                  >
                    TOTAL
                  </div>
                </div>

                {/* ── Body Rows ── */}
                <div className="flex flex-col">
                  {paginatedData.length === 0 ? (
                    <div className="py-20 text-center text-slate-400 font-medium italic border-b border-slate-100">
                      No matching personnel found for current filters.
                    </div>
                  ) : (
                    paginatedData.map((emp) => {
                      const empLogs = attendanceRecords.filter(r => String(r.employee_id || r.employeeId || '') === String(emp.id));
                      let presentCount = 0;

                      return (
                        <div key={emp.id} className="flex group border-b border-slate-100 h-[64px] transition-colors hover:bg-slate-50/30">
                          {/* Sticky name column — z-10 */}
                          <div className={`sticky left-0 z-10 w-[250px] min-w-[250px] border-r border-slate-200 bg-white px-6 flex items-center transition-shadow duration-300 ${scrolledX > 10 ? 'shadow-[10px_0_15px_-10px_rgba(0,0,0,0.15)]' : ''}`}>
                            <div className="flex flex-col gap-0.5 overflow-hidden">
                              <span className="text-[12px] font-black text-slate-700 truncate group-hover:text-indigo-600 transition-colors">{emp.name}</span>
                              <span className="text-[9px] font-bold text-slate-400 tracking-tight">{emp.employee_code || 'No ID'}</span>
                            </div>
                          </div>

                          {/* Day cells — z-0 */}
                          <div className="flex bg-white z-0">
                            {daysInRange.map((date, j) => {
                              const dStr = date.toISOString().split('T')[0];
                              const log = empLogs.find(l => l.date === dStr);
                              const isToday = dStr === getLocalDate();
                              const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                              const isFuture = dStr > getLocalDate();
                              const status = isFuture ? 'future' : (log?.status || 'absent');

                              if (status === 'present' || status === 'ot' || status === 'od') presentCount += 1;
                              else if (status === 'hf') presentCount += 0.5;

                              return (
                                <div key={j} className="w-[55px] min-w-[55px] border-r border-slate-100 z-0">
                                  <CompactAttendanceCell
                                    log={log}
                                    dateStr={dStr}
                                    isFuture={isFuture}
                                    isAdmin={isAdmin}
                                    isToday={isToday}
                                    isWeekend={isWeekend}
                                    onClick={() => handleCellClick(emp, dStr, log)}
                                  />
                                </div>
                              );
                            })}
                          </div>

                          {/* Sticky total — z-10 */}
                          <div className={`sticky right-0 z-10 w-[80px] min-w-[80px] border-l border-slate-200 flex items-center justify-center font-black text-[13px] transition-shadow duration-300 ${presentCount > (daysInRange.length / 2) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'} ${scrolledX < (scrollContainerRef.current?.scrollWidth - scrollContainerRef.current?.clientWidth - 10) ? 'shadow-[-15px_0_20px_-10px_rgba(0,0,0,0.15)]' : ''}`}>
                            {presentCount}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* ===== PAGINATION (Always Visible at Bottom) ===== */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-300 flex justify-center bg-[#f8f9fb] flex-shrink-0">
            <Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}

        {/* Detail Drawer */}
        <AttendanceDetailDrawer 
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          data={selectedCellDetail}
          onEdit={openEditModal}
          isAdmin={isAdmin}
        />

        {/* Edit Status Modal */}
        {editingCell && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-reveal border border-slate-100">
              <div className="bg-slate-50/80 border-b border-slate-100 px-6 py-5 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-slate-800 text-lg">Update Attendance</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{editingCell.empName} • {editingCell.date}</p>
                </div>
                <button onClick={() => setEditingCell(null)} className="text-slate-400 hover:text-slate-600 bg-white shadow-sm border border-slate-100 p-2 rounded-xl transition-all">
                  <X size={16} />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Current Status</label>
                  <select 
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-semibold outline-none focus:ring-2 focus:ring-offset-1 transition-all"
                    style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                    <option value="od">On Duty</option>
                    <option value="hf">Half Day</option>
                    <option value="late">Late</option>
                    <option value="ot">Overtime</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Reason Code</label>
                  <select 
                    value={reasonCode}
                    onChange={(e) => setReasonCode(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-semibold outline-none focus:ring-2 focus:ring-offset-1 transition-all"
                    style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                  >
                    <option value="">Select reason...</option>
                    {REASON_CODES.map((rc) => (
                      <option key={rc.value} value={rc.value}>{rc.label}</option>
                    ))}
                  </select>
                </div>

                {newStatus === 'ot' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">OT Hours</label>
                    <input 
                      type="number" 
                      min="0" 
                      step="0.5"
                      value={otHours}
                      onChange={(e) => setOtHours(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-semibold outline-none focus:ring-2 focus:ring-offset-1 transition-all"
                      style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Comment (Optional)</label>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows="3"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-semibold outline-none focus:ring-2 focus:ring-offset-1 transition-all resize-none"
                    style={{ focusRingColor: 'rgb(var(--color-primary))' }}
                    placeholder="Add notes..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={handleSaveStatus}
                    disabled={savingStatus}
                    className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r font-black text-white text-sm uppercase tracking-wider transition-all disabled:opacity-50"
                    style={{ background: savingStatus ? '#ccc' : 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' }}
                  >
                    {savingStatus ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Save'}
                  </button>
                  <button 
                    onClick={() => setEditingCell(null)}
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white font-black text-slate-700 text-sm uppercase tracking-wider hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes reveal {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-reveal {
          animation: reveal 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default DailyAttendance;
