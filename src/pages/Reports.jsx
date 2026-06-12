import React, { useState, useEffect, useCallback } from 'react';
import { 
  FileText, Download, Filter, Calendar, Loader2, AlertCircle, PieChart, Users, 
  FileSpreadsheet, ClipboardList, Building, LayoutGrid, Search, UserCircle
} from 'lucide-react';
import { attendanceApi, employeesApi, masterApi } from '../services/attendance.api';
import Card from '../components/Card';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// Reusable SVG Ring Chart (Donut Style)
const SVGChart = ({ data, total, label = "Total" }) => {
  const radius = 35;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  let currentOffset = 0;
  const totalGapSize = data.length > 1 ? data.length * 2 : 0;
  const availableCircumference = circumference - totalGapSize;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-44 h-44 lg:w-48 lg:h-48">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 overflow-visible">
          {data.map((slice, i) => {
            const percentage = slice.value / (total || 1);
            const dashLength = percentage * availableCircumference;
            const dashOffset = -currentOffset;
            currentOffset += dashLength + (data.length > 1 ? 2 : 0);
            return (
              <circle
                key={i}
                cx="50" cy="50" r={radius}
                fill="none" stroke={slice.color} strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
          <span className="text-2xl lg:text-3xl font-black text-slate-900 tracking-tighter">{total}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 px-2">
        {data.map((slice, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: slice.color }}></div>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tight">{slice.label}: {slice.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Reports = () => {
  // State for Visualization
  const [pieRecords, setPieRecords] = useState([]);
  const [pieStats, setPieStats] = useState({ active: 0, inactive: 0 });
  const [isPieLoading, setIsPieLoading] = useState(false);

  // --- ATTENDANCE HISTORY REPORT SYSTEM ---
  const [reportData, setReportData] = useState([]);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [viewType, setViewType] = useState('daily');
  
  // Filters
  const getLocalDate = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().split('T')[0];
  };

  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 864e5).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(getLocalDate());
  const [filterUnit, setFilterUnit] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterEmp, setFilterEmp] = useState('ALL');

  // Master Data
  const [masterUnits, setMasterUnits] = useState([]);
  const [masterDepts, setMasterDepts] = useState([]);
  const [masterEmps, setMasterEmps] = useState([]);
  const [isExternalMode, setIsExternalMode] = useState(false);

  useEffect(() => {
    const handleIntegrationChange = () => {
      fetchPieData().then((external) => fetchMaster(external));
      fetchReport();
    };

    window.addEventListener('integrationchange', handleIntegrationChange);
    return () => window.removeEventListener('integrationchange', handleIntegrationChange);
  }, [fetchPieData, fetchReport]);

  const fetchPieData = useCallback(async () => {
    setIsPieLoading(true);
    try {
      const res = await attendanceApi.getAttendance({ startDate, endDate });
      if (res?.data?.success) {
        const attendanceRows = res.data.data?.attendance || [];
        const externalMode = attendanceRows.some((row) => typeof row?.employee_id === 'string');
        setIsExternalMode(externalMode);
        setPieRecords(attendanceRows);
        setPieStats(res.data.data?.userStats || { active: 0, inactive: 0 });
        return externalMode;
      }
    } catch (err) { console.error("Pie data fetch fail", err); }
    finally { setIsPieLoading(false); }
    return false;
  }, [startDate, endDate]);

  const fetchMaster = useCallback(async (externalMode) => {
    if (externalMode) {
      setMasterUnits([]);
      setMasterDepts([]);
      setMasterEmps([]);
      return;
    }

    try {
      const [mRes, eRes] = await Promise.all([
        masterApi.getMasterData(),
        employeesApi.list()
      ]);
      
      if (mRes?.data?.success && mRes.data.data) {
        setMasterUnits(mRes.data.data.units || []);
        setMasterDepts(mRes.data.data.departments || []);
      }
      
      if (eRes?.data?.success) {
        const empPayload = eRes.data?.data ?? {};
        const emps = Array.isArray(empPayload) ? empPayload : Array.isArray(empPayload.official) ? empPayload.official : [];
        setMasterEmps(emps);
      }
    } catch (err) { console.error("Master fetch fail", err); }
  }, []);

  // 1. Initial Data Load
  useEffect(() => {
    const bootstrap = async () => {
      const external = await fetchPieData();
      await fetchMaster(external);
      await fetchReport();
    };

    bootstrap();
  }, [fetchPieData, fetchMaster, fetchReport]);

  const fetchReport = useCallback(async () => {
    setIsReportLoading(true);
    try {
      const res = await attendanceApi.getReport({
        viewType,
        fromDate: startDate,
        toDate: endDate,
        unitId: filterUnit,
        departmentId: filterDept,
        employeeId: filterEmp === 'ALL' ? undefined : filterEmp,
      });
      if (res?.data?.success) setReportData(res.data.data || []);
    } catch (err) { console.error(err); }
    finally { setIsReportLoading(false); }
  }, [viewType, startDate, endDate, filterUnit, filterDept, filterEmp]);

  useEffect(() => {
    fetchReport();
  }, [viewType, filterUnit, filterDept, filterEmp]);

  const handleExcelExport = () => {
    if (reportData.length === 0) return;
    let headers = [];
    let rows = [];

    if (viewType === 'daily') {
      headers = ["Date", "Employee ID", "Name", "Branch", "Status", "In Time", "Out Time", "Work Hours"];
      rows = reportData.map(r => [
        r.date, r.employee?.employee_code, r.employee?.name, r.employee?.unit?.unit_name || '-',
        r.status.toUpperCase(), r.check_in || '-', r.check_out || '-', r.ot_hours || '0'
      ]);
    } else {
      headers = ["Period", "Employee ID", "Name", "Present", "Absent", "Half Day", "Leave", "Total Days"];
      rows = reportData.map(r => [
        r?.period || '-', r.employee?.employee_code || '-', r.employee?.name || '-',
        r.present || 0, r.absent || 0, r.halfday || 0, r.leave || 0, r.totalDays || 0
      ]);
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers, ...rows].map(e => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `Attendance_History_${viewType}_${startDate}.csv`;
    link.click();
  };

  const handlePDFExport = () => {
    if (reportData.length === 0) return;
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Attendance History Report", 14, 22);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Period: ${startDate} to ${endDate}`, 14, 30);
      doc.text(`View Type: ${viewType.toUpperCase()}`, 14, 35);

      const headers = viewType === 'daily' 
        ? [['Date', 'Emp Code', 'Name', 'Status', 'In', 'Out', 'OT']]
        : [['Period', 'Emp Code', 'Name', 'Pres', 'Abs', 'HD', 'Leave', 'Total']];

      const rows = viewType === 'daily'
        ? reportData.map(r => [
            r.date, r.employee?.employee_code, r.employee?.name,
            r.status.toUpperCase(), r.check_in || '-', r.check_out || '-', r.ot_hours || '0'
          ])
        : reportData.map(r => [
            r.period, r.employee?.employee_code, r.employee?.name,
            r.present, r.absent, r.halfday, r.leave, r.totalDays
          ]);

      doc.autoTable({
        startY: 45,
        head: headers,
        body: rows,
        theme: 'striped',
        headStyles: { fillColor: [51, 65, 85] }
      });

      doc.save(`Attendance_History_${date}.pdf`);
    } catch (err) {
      console.error(err);
    }
  };

  // Pie Chart Data
  const attendanceSlices = [
    { label: 'Present', value: pieRecords.filter(r => r.status === 'present' || r.status === 'ot').length, color: '#10b981' },
    { label: 'Absent',  value: pieRecords.filter(r => r.status === 'absent').length,  color: '#f43f5e' },
    { label: 'Half Day',value: pieRecords.filter(r => r.status === 'hf').length,      color: '#3b82f6' },
    { label: 'Leave',   value: pieRecords.filter(r => r.status === 'leave').length,   color: '#f59e0b' }
  ].filter(s => s.value > 0);

  const statusSlices = [
    { label: 'Active',   value: pieStats.active,  color: '#10b981' },
    { label: 'Inactive', value: pieStats.inactive, color: '#cbd5e1' }
  ].filter(s => s.value > 0);

  return (
    <div className="layout-wrapper page-stack animate-in fade-in duration-700 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <ClipboardList className="text-[#f59e0b]" /> Attendance History
          </h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">Operational Tracking & HR Analysis</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleExcelExport}
            className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 font-black py-3.5 px-6 rounded-2xl hover:bg-slate-200 active:scale-95 transition-all text-xs uppercase tracking-widest"
          >
            <FileSpreadsheet size={16} /> CSV
          </button>
          <button 
            onClick={handlePDFExport}
            className="flex items-center justify-center gap-2 bg-emerald-600 text-white font-black py-3.5 px-6 rounded-2xl shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all text-xs uppercase tracking-widest"
          >
            <FileText size={16} /> Download PDF
          </button>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-slate-50/50 border-none shadow-none flex flex-col items-center justify-center py-8">
           <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Attendance Distribution</h4>
           <SVGChart data={attendanceSlices} total={pieRecords.length} label="Entries" />
        </Card>
        <Card className="bg-slate-50/50 border-none shadow-none flex flex-col items-center justify-center py-8">
           <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Workforce Vitals</h4>
           <SVGChart data={statusSlices} total={pieStats.active + pieStats.inactive} label="Total Staff" />
        </Card>
      </div>

      {/* Modern Filter Section */}
      <Card title="Audit Filters" className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Calendar size={12}/> View Type</label>
             <select value={viewType} onChange={(e) => setViewType(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-black text-xs text-slate-700 outline-none focus:ring-2 focus:ring-[#f59e0b]/10">
                <option value="daily">Daily View</option>
                <option value="weekly">Weekly Summary</option>
                <option value="monthly">Monthly Aggregate</option>
                <option value="yearly">Yearly Breakdown</option>
             </select>
          </div>
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><ClipboardList size={12}/> Date Range</label>
             <div className="flex gap-2">
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-bold text-[11px] text-slate-700" />
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-bold text-[11px] text-slate-700" />
             </div>
          </div>
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Building size={12}/> Branch</label>
             <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-black text-xs text-slate-700 outline-none">
                <option value="ALL">All Branches</option>
                {masterUnits.map(u => <option key={u.id} value={u.id}>{u.unit_name}</option>)}
             </select>
          </div>
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><LayoutGrid size={12}/> Department</label>
             <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-black text-xs text-slate-700 outline-none">
                <option value="ALL">All Depts</option>
                 {[...new Set(masterDepts.map(d => d?.name).filter(Boolean))].sort().map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
             </select>
          </div>
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><UserCircle size={12}/> Employee</label>
             <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 font-black text-xs text-slate-700 outline-none">
                <option value="ALL">All Personnel</option>
                {masterEmps.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
             </select>
          </div>
        </div>
        <button 
           onClick={fetchReport}
           disabled={isReportLoading}
           className="mt-6 w-full flex items-center justify-center gap-2 bg-slate-900 text-white font-black py-4 rounded-xl hover:bg-black active:scale-95 transition-all text-xs uppercase tracking-widest"
        >
          {isReportLoading ? <Loader2 className="animate-spin" size={18} /> : <span>Execute Audit Query</span>}
        </button>
      </Card>

      <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl min-h-[400px] relative">
        {isReportLoading && (
           <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center gap-3">
              <Loader2 className="animate-spin text-[rgb(var(--color-primary))]" size={32} />
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500">Compiling Data Stream...</p>
           </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                {viewType === 'daily' ? (
                  <>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Temporal Mark</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Personnel Identity</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Branch</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Efficiency Node</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Entry / Exit</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">OT Hours</th>
                  </>
                ) : (
                  <>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Cyclical Period</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Personnel Identity</th>
                    <th className="px-8 py-5 text-[10px] font-black text-emerald-500 uppercase tracking-[0.15em]">Present</th>
                    <th className="px-8 py-5 text-[10px] font-black text-rose-500 uppercase tracking-[0.15em]">Absent</th>
                    <th className="px-8 py-5 text-[10px] font-black text-amber-500 uppercase tracking-[0.15em]">Half Day</th>
                    <th className="px-8 py-5 text-[10px] font-black text-indigo-500 uppercase tracking-[0.15em]">Leave</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-800 uppercase tracking-[0.15em]">Aggregate</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-32 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <ClipboardList className="h-10 w-10 text-slate-200" />
                      <p className="font-black text-slate-300 uppercase tracking-[0.2em] text-[10px]">No audit trails detected for this query</p>
                    </div>
                  </td>
                </tr>
              ) : (
                reportData.map((r, i) => (
                  <tr key={i} className="group hover:bg-[rgb(var(--color-primary-soft),0.05)] transition-all duration-300 animate-reveal" style={{ animationDelay: `${i * 30}ms` }}>
                    {viewType === 'daily' ? (
                      <>
                        <td className="px-8 py-5 text-[11px] font-black text-slate-400 group-hover:text-[rgb(var(--color-primary))] transition-colors">{r.date}</td>
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                             <span className="font-bold text-slate-800 text-[13px] group-hover:text-[rgb(var(--color-primary))] transition-colors">{r.employee?.name}</span>
                             <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{r.employee?.employee_code}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-[12px] font-bold text-slate-600">{r.employee?.unit?.unit_name || '-'}</td>
                        <td className="px-8 py-5">
                          <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                            r.status === 'present' ? 'bg-emerald-50 text-emerald-600' :
                            r.status === 'absent' ? 'bg-rose-50 text-rose-600' :
                            r.status === 'ot' ? 'bg-purple-50 text-purple-600' :
                            'bg-amber-50 text-amber-600'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2 font-black text-slate-700 text-[12px]">
                             <span className="px-2 py-1 bg-gray-50 rounded-lg border border-gray-100">{r.check_in?.substring(11, 16) || '--:--'}</span>
                             <span className="text-gray-300">/</span>
                             <span className="px-2 py-1 bg-gray-50 rounded-lg border border-gray-100">{r.check_out?.substring(11, 16) || '--:--'}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 font-black text-slate-900 text-[13px]">{r.ot_hours || '0.00'}</td>
                      </>
                    ) : (
                      <>
                        <td className="px-8 py-5 text-[11px] font-black text-slate-400">{r.period}</td>
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                             <span className="font-bold text-slate-800 text-[13px] group-hover:text-[rgb(var(--color-primary))] transition-colors">{r.employee?.name}</span>
                             <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{r.employee?.employee_code}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 font-black text-emerald-600 text-sm">{r.present}</td>
                        <td className="px-8 py-5 font-black text-rose-600 text-sm">{r.absent}</td>
                        <td className="px-8 py-5 font-black text-amber-600 text-sm">{r.halfday}</td>
                        <td className="px-8 py-5 font-black text-indigo-600 text-sm">{r.leave}</td>
                        <td className="px-8 py-5 font-black text-slate-900 text-sm">{r.totalDays}</td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
            {reportData.length > 0 && (
               <tfoot className="bg-slate-900 text-white font-black uppercase tracking-[0.15em] text-[10px]">
                  <tr>
                    <td className="px-8 py-6 rounded-bl-[24px]">Aggregate Data</td>
                    <td className="px-8 py-6">-</td>
                    {viewType === 'daily' ? (
                       <td colSpan="4" className="px-8 py-6 text-right rounded-br-[24px]">Audited Records: {reportData.length} Units</td>
                    ) : (
                      <>
                        <td className="px-8 py-6">{reportData.reduce((acc, r) => acc + Number(r.present || 0), 0)}</td>
                        <td className="px-8 py-6">{reportData.reduce((acc, r) => acc + Number(r.absent || 0), 0)}</td>
                        <td className="px-8 py-6">{reportData.reduce((acc, r) => acc + Number(r.halfday || 0), 0)}</td>
                        <td className="px-8 py-6">{reportData.reduce((acc, r) => acc + Number(r.leave || 0), 0)}</td>
                        <td className="px-8 py-6 rounded-br-[24px]">{reportData.reduce((acc, r) => acc + Number(r.totalDays || 0), 0)}</td>
                      </>
                    )}
                  </tr>
               </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
