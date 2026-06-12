import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Loader2, Printer, Wallet, Users, Building, UserCircle, FileText, Landmark } from 'lucide-react';
import { attendanceApi, employeesApi, masterApi } from '../services/attendance.api';
import Card from '../components/Card';

const STANDARD_WORK_DAYS = 26;

const toNumber = (value) => Number(value || 0);
const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const getWorkingDaysInRange = (start, end) => {
  const startDate = new Date(start);
  const endDate = new Date(end);
  let days = 0;

  for (let cursor = new Date(startDate); cursor <= endDate; cursor.setDate(cursor.getDate() + 1)) {
    const day = cursor.getDay();
    if (day !== 0) days += 1;
  }

  return days || 1;
};

const getPayableUnitsFromDailyStatus = (status) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'present' || normalized === 'ot') return 1;
  if (normalized === 'hf' || normalized === 'halfday' || normalized === 'half_day') return 0.5;
  return 0;
};

const Payroll = () => {
  const [viewType, setViewType] = useState('monthly');
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterUnit, setFilterUnit] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterEmp, setFilterEmp] = useState('ALL');

  const [masterUnits, setMasterUnits] = useState([]);
  const [masterDepts, setMasterDepts] = useState([]);
  const [masterEmps, setMasterEmps] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const [mRes, eRes] = await Promise.all([
          masterApi.getMasterData(),
          employeesApi.list(),
        ]);

        if (mRes.data?.success) {
          setMasterUnits(mRes.data.data?.units || []);
          setMasterDepts(mRes.data.data?.departments || []);
        }

        if (eRes.data?.success) {
          const empPayload = eRes.data?.data ?? {};
          const emps = Array.isArray(empPayload) ? empPayload : Array.isArray(empPayload.official) ? empPayload.official : [];
          setMasterEmps(emps);
        }
      } catch (err) {
        console.error('Failed to load payroll masters', err);
      }
    };

    loadMasters();
  }, []);

  const fetchPayroll = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await attendanceApi.getReport({
        viewType,
        fromDate: startDate,
        toDate: endDate,
        unitId: filterUnit === 'ALL' ? undefined : filterUnit,
        departmentId: filterDept === 'ALL' ? undefined : filterDept,
        employeeId: filterEmp === 'ALL' ? undefined : filterEmp,
      });

      if (res.data?.success) {
        setReportData(Array.isArray(res.data.data) ? res.data.data : []);
      } else {
        setReportData([]);
      }
    } catch (err) {
      console.error('Failed to load payroll report', err);
      setReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [viewType, startDate, endDate, filterUnit, filterDept, filterEmp]);

  useEffect(() => {
    fetchPayroll();
  }, [fetchPayroll]);

  const payrollRows = useMemo(() => {
    const rows = reportData.map((row) => {
      const employee = row.employee || {};
      const salary = toNumber(employee.salary);
      const dailyRate = salary / STANDARD_WORK_DAYS;

      if (viewType === 'daily') {
        const payableUnits = getPayableUnitsFromDailyStatus(row.status);
        const gross = round2(dailyRate * payableUnits);
        const deduction = round2(Math.max(0, salary - gross));

        return {
          id: `${employee.id || row.employee_id || 'emp'}-${row.date || row.period || Math.random()}`,
          employeeId: employee.id || row.employee_id,
          employee,
          periodLabel: row.date,
          branch: employee.unit?.unit_name || '-',
          department: employee.department?.name || '-',
          statusCounts: {
            present: row.status === 'present' || row.status === 'ot' ? 1 : 0,
            absent: row.status === 'absent' ? 1 : 0,
            halfday: row.status === 'hf' ? 1 : 0,
            leave: row.status === 'leave' ? 1 : 0,
          },
          payableUnits,
          gross,
          deduction,
          netPay: gross,
          sourceRow: row,
        };
      }

      const present = toNumber(row.present);
      const absent = toNumber(row.absent);
      const halfday = toNumber(row.halfday);
      const leave = toNumber(row.leave);
      const payableUnits = present + (halfday * 0.5);
      const gross = round2(dailyRate * payableUnits);
      const deduction = round2(Math.max(0, salary - gross));

      return {
        id: `${employee.id || row.employee_id || 'emp'}-${row.period || Math.random()}`,
        employeeId: employee.id || row.employee_id,
        employee,
        periodLabel: row.period || '-',
        branch: employee.unit?.unit_name || '-',
        department: employee.department?.name || '-',
        statusCounts: { present, absent, halfday, leave },
        payableUnits,
        gross,
        deduction,
        netPay: gross,
        sourceRow: row,
      };
    });

    return rows.sort((a, b) => String(a.employee?.name || '').localeCompare(String(b.employee?.name || '')));
  }, [reportData, viewType]);

  const employeePaySlips = useMemo(() => {
    const map = new Map();

    payrollRows.forEach((row) => {
      const key = row.employeeId || row.employee?.id || row.id;
      if (!map.has(key)) {
        map.set(key, {
          ...row,
          statusCounts: { ...row.statusCounts },
          payableUnits: 0,
          gross: 0,
          deduction: 0,
          netPay: 0,
          entries: 0,
        });
      }

      const current = map.get(key);
      current.statusCounts.present += row.statusCounts.present || 0;
      current.statusCounts.absent += row.statusCounts.absent || 0;
      current.statusCounts.halfday += row.statusCounts.halfday || 0;
      current.statusCounts.leave += row.statusCounts.leave || 0;
      current.payableUnits += row.payableUnits || 0;
      current.gross += row.gross || 0;
      current.deduction += row.deduction || 0;
      current.netPay += row.netPay || 0;
      current.entries += 1;
    });

    return Array.from(map.values()).map((item) => ({
      ...item,
      gross: round2(item.gross),
      deduction: round2(item.deduction),
      netPay: round2(item.netPay),
      payableUnits: round2(item.payableUnits),
    }));
  }, [payrollRows]);

  useEffect(() => {
    if (!selectedEmployeeId && employeePaySlips.length > 0) {
      setSelectedEmployeeId(employeePaySlips[0].employeeId);
    }
    if (selectedEmployeeId && !employeePaySlips.some((row) => String(row.employeeId) === String(selectedEmployeeId))) {
      setSelectedEmployeeId(employeePaySlips[0]?.employeeId || null);
    }
  }, [employeePaySlips, selectedEmployeeId]);

  const selectedPayslip = useMemo(() => {
    if (!employeePaySlips.length) return null;
    return employeePaySlips.find((row) => String(row.employeeId) === String(selectedEmployeeId)) || employeePaySlips[0];
  }, [employeePaySlips, selectedEmployeeId]);

  const totalPayout = useMemo(
    () => round2(payrollRows.reduce((sum, row) => sum + (row.netPay || 0), 0)),
    [payrollRows]
  );

  const totalEmployees = useMemo(
    () => new Set(payrollRows.map((row) => String(row.employeeId))).size,
    [payrollRows]
  );

  const totalPayableUnits = useMemo(
    () => round2(payrollRows.reduce((sum, row) => sum + (row.payableUnits || 0), 0)),
    [payrollRows]
  );

  const exportCsv = () => {
    if (!payrollRows.length) return;

    const headers = ['Employee Code', 'Employee', 'Branch', 'Period', 'Payable Units', 'Gross Pay', 'Deduction', 'Net Pay'];
    const rows = payrollRows.map((row) => [
      row.employee?.employee_code || '-',
      row.employee?.name || '-',
      row.branch || '-',
      row.periodLabel || '-',
      row.payableUnits,
      row.gross,
      row.deduction,
      row.netPay,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `Payroll_${viewType}_${startDate}_${endDate}.csv`;
    link.click();
  };

  const handlePrintPayslip = () => {
    if (!selectedPayslip) return;

    const title = `Payslip - ${selectedPayslip.employee?.name || 'Employee'}`;
    const period = `${viewType.toUpperCase()} | ${startDate} to ${endDate}`;
    const html = `
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; padding: 32px; color: #0f172a; }
            .card { border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px; }
            .title { font-size: 24px; font-weight: 800; margin: 0 0 8px; }
            .muted { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: .12em; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 20px; }
            .row { padding: 12px 0; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; gap: 12px; }
            .label { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
            .value { font-weight: 700; }
            .total { margin-top: 18px; padding-top: 18px; border-top: 2px solid #0f172a; font-size: 18px; font-weight: 800; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="muted">WorkZen Payroll</div>
            <h1 class="title">Payslip</h1>
            <div>${period}</div>
            <div class="grid">
              <div><div class="label">Employee</div><div class="value">${selectedPayslip.employee?.name || '-'}</div></div>
              <div><div class="label">Code</div><div class="value">${selectedPayslip.employee?.employee_code || '-'}</div></div>
              <div><div class="label">Branch</div><div class="value">${selectedPayslip.branch || '-'}</div></div>
              <div><div class="label">Department</div><div class="value">${selectedPayslip.department || '-'}</div></div>
            </div>
            <div class="row"><span class="label">Base Salary</span><span class="value">₹${toNumber(selectedPayslip.employee?.salary).toLocaleString()}</span></div>
            <div class="row"><span class="label">Payable Units</span><span class="value">${selectedPayslip.payableUnits}</span></div>
            <div class="row"><span class="label">Gross Pay</span><span class="value">₹${selectedPayslip.gross.toLocaleString()}</span></div>
            <div class="row"><span class="label">Deduction</span><span class="value">₹${selectedPayslip.deduction.toLocaleString()}</span></div>
            <div class="total">Net Pay: ₹${selectedPayslip.netPay.toLocaleString()}</div>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `;

    const popup = window.open('', '_blank', 'width=900,height=900');
    if (popup) {
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-24 max-w-[1200px] mx-auto px-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-title">Payroll Module</p>
          <h2 className="title-text mt-1 flex items-center gap-3 text-[26px]">
            <Wallet className="h-7 w-7" style={{ color: 'rgb(var(--color-primary))' }} />
            Payroll
          </h2>
          <p className="mt-2 text-sm text-[rgb(var(--color-muted))]">
            Salary calculation is based on existing employee salary and attendance data. Standard working days are assumed to be 26 per month.
          </p>
        </div>

        <div className="flex gap-3">
          <button onClick={exportCsv} className="btn-secondary">
            <Download size={18} /> Export CSV
          </button>
          <button onClick={handlePrintPayslip} disabled={!selectedPayslip} className="btn-primary">
            <Printer size={18} /> Print Payslip
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="Total Payout" value={`₹${totalPayout.toLocaleString()}`} icon={Wallet} />
        <Card title="Employees Covered" value={totalEmployees} icon={Users} />
        <Card title="Payable Units" value={totalPayableUnits} icon={Calendar} />
        <Card title="Selected Net Pay" value={`₹${(selectedPayslip?.netPay || 0).toLocaleString()}`} icon={FileText} />
      </div>

      <Card title="Payroll Filters" className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Calendar size={12} /> View Type
            </label>
            <select value={viewType} onChange={(e) => setViewType(e.target.value)} className="input">
              <option value="daily">Daily View</option>
              <option value="weekly">Weekly Summary</option>
              <option value="monthly">Monthly Aggregate</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Calendar size={12} /> Date Range
            </label>
            <div className="flex gap-2">
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Building size={12} /> Branch
            </label>
            <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)} className="input">
              <option value="ALL">All Branches</option>
              {masterUnits.map((u) => (
                <option key={u.id} value={u.id}>{u.unit_name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Landmark size={12} /> Department
            </label>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input">
              <option value="ALL">All Departments</option>
              {masterDepts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <UserCircle size={12} /> Employee
            </label>
            <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)} className="input">
              <option value="ALL">All Employees</option>
              {masterEmps.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.employee_code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button onClick={fetchPayroll} disabled={isLoading} className="btn-primary mt-6 w-full">
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <span>Generate Payroll Report</span>}
        </button>
      </Card>

      <Card className="overflow-hidden p-0 relative border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] min-h-[380px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-20 flex items-center justify-center">
            <Loader2 className="animate-spin text-violet-600" size={32} />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/80">
              {viewType === 'daily' ? (
                <tr>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Branch</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Payable Units</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Gross Pay</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Period</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Branch</th>
                  <th className="px-8 py-5 text-[10px] font-black text-emerald-500 uppercase tracking-widest">Present</th>
                  <th className="px-8 py-5 text-[10px] font-black text-rose-500 uppercase tracking-widest">Absent</th>
                  <th className="px-8 py-5 text-[10px] font-black text-[#f59e0b] uppercase tracking-widest">Half Day</th>
                  <th className="px-8 py-5 text-[10px] font-black text-amber-500 uppercase tracking-widest">Leave</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-800 uppercase tracking-widest">Gross Pay</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-800 uppercase tracking-widest">Action</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollRows.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-24 text-center font-black text-slate-300 uppercase tracking-widest text-xs italic">
                    No payroll data found for current query
                  </td>
                </tr>
              ) : (
                payrollRows.map((row) => (
                  <tr
                    key={row.id}
                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${String(selectedEmployeeId) === String(row.employeeId) ? 'bg-[#f59e0b]/10' : ''}`}
                    onClick={() => setSelectedEmployeeId(row.employeeId)}
                  >
                    {viewType === 'daily' ? (
                      <>
                        <td className="px-8 py-5 text-[11px] font-bold text-slate-500">{row.periodLabel}</td>
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                            <span className="font-black text-slate-900 text-[13px]">{row.employee?.name}</span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{row.employee?.employee_code}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-[11px] font-bold text-slate-500">{row.branch}</td>
                        <td className="px-8 py-5">
                          <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                            row.sourceRow?.status === 'present' ? 'bg-emerald-50 text-emerald-600' :
                            row.sourceRow?.status === 'absent' ? 'bg-rose-50 text-rose-600' :
                            row.sourceRow?.status === 'ot' ? 'bg-[#f59e0b]/10 text-[#d97706]' :
                            'bg-amber-50 text-[#f59e0b]'
                          }`}>
                            {row.sourceRow?.status}
                          </span>
                        </td>
                        <td className="px-8 py-5 font-black text-slate-900 text-sm">{row.payableUnits}</td>
                        <td className="px-8 py-5 font-black text-slate-900 text-sm">₹{row.gross.toLocaleString()}</td>
                        <td className="px-8 py-5">
                          <button className="text-[11px] font-bold text-violet-600">Payslip</button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-8 py-5 text-[11px] font-bold text-slate-500">{row.periodLabel}</td>
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                            <span className="font-black text-slate-900 text-[13px]">{row.employee?.name}</span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{row.employee?.employee_code}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-[11px] font-bold text-slate-500">{row.branch}</td>
                        <td className="px-8 py-5 font-black text-emerald-600 text-sm">{row.statusCounts.present}</td>
                        <td className="px-8 py-5 font-black text-rose-600 text-sm">{row.statusCounts.absent}</td>
                        <td className="px-8 py-5 font-black text-[#f59e0b] text-sm">{row.statusCounts.halfday}</td>
                        <td className="px-8 py-5 font-black text-amber-600 text-sm">{row.statusCounts.leave}</td>
                        <td className="px-8 py-5 font-black text-slate-900 text-sm">₹{row.gross.toLocaleString()}</td>
                        <td className="px-8 py-5">
                          <button className="text-[11px] font-bold text-violet-600">Payslip</button>
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Individual Payslip" className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        {!selectedPayslip ? (
          <p className="text-sm text-slate-500">Select an employee row to preview the payslip.</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-4">
              <div className="rounded-[22px] bg-violet-50 p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-500">Employee</p>
                <h3 className="mt-1 text-[22px] font-black text-slate-900">{selectedPayslip.employee?.name}</h3>
                <p className="text-sm text-slate-500">{selectedPayslip.employee?.employee_code}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Base Salary</p>
                  <p className="mt-2 text-[22px] font-black text-slate-900">₹{toNumber(selectedPayslip.employee?.salary).toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Payable Units</p>
                  <p className="mt-2 text-[22px] font-black text-slate-900">{selectedPayslip.payableUnits}</p>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Gross Pay</p>
                  <p className="mt-2 text-[22px] font-black text-emerald-600">₹{selectedPayslip.gross.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Net Pay</p>
                  <p className="mt-2 text-[22px] font-black text-violet-600">₹{selectedPayslip.netPay.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-100 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Payslip Summary</p>
                  <h4 className="mt-1 text-[18px] font-black text-slate-900">Attendance-based payout</h4>
                </div>
                <Wallet className="h-8 w-8 text-violet-600" />
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-500">Present</span>
                  <span className="font-black text-emerald-600">{selectedPayslip.statusCounts.present}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-500">Absent</span>
                  <span className="font-black text-rose-600">{selectedPayslip.statusCounts.absent}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-500">Half Day</span>
                  <span className="font-black text-[#f59e0b]">{selectedPayslip.statusCounts.halfday}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-500">Deduction</span>
                  <span className="font-black text-slate-900">₹{selectedPayslip.deduction.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Payroll;
