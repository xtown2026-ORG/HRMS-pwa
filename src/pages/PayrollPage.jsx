import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Building,
  Calendar,
  Download,
  FileText,
  Landmark,
  Loader2,
  Printer,
  UserCircle,
  Users,
  Wallet,
} from 'lucide-react';
import { attendanceApi, employeesApi, masterApi } from '../services/attendance.api';
import Card from '../components/Card';

const STANDARD_WORK_DAYS = 26;

const toNumber = (value) => Number(value || 0);
const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(toNumber(value));

const getPayableUnitsFromDailyStatus = (status) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'present' || normalized === 'ot') return 1;
  if (normalized === 'hf' || normalized === 'halfday' || normalized === 'half_day') return 0.5;
  return 0;
};

const PayrollPage = () => {
  const [viewType, setViewType] = useState('monthly');
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterUnit, setFilterUnit] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterEmp, setFilterEmp] = useState('ALL');

  const [masterUnits, setMasterUnits] = useState([]);
  const [masterDepts, setMasterDepts] = useState([]);
  const [masterEmps, setMasterEmps] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState(null);

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const [mRes, eRes] = await Promise.all([masterApi.getMasterData(), employeesApi.list()]);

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
        console.error('Failed to load payroll master data', err);
        toast.error('Failed to load payroll master data');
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
      toast.error(err?.response?.data?.message || 'Failed to load payroll report');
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

        return {
          id: `${employee.id || row.employee_id || 'emp'}-${row.date || 'row'}`,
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
          deduction: round2(Math.max(0, salary - gross)),
          netPay: gross,
          sourceRow: row,
        };
      }

      const present = toNumber(row.present);
      const absent = toNumber(row.absent);
      const halfday = toNumber(row.halfday);
      const leave = toNumber(row.leave);
      const payableUnits = present + halfday * 0.5;
      const gross = round2(dailyRate * payableUnits);

      return {
        id: `${employee.id || row.employee_id || 'emp'}-${row.period || 'period'}`,
        employeeId: employee.id || row.employee_id,
        employee,
        periodLabel: row.period || '-',
        branch: employee.unit?.unit_name || '-',
        department: employee.department?.name || '-',
        statusCounts: { present, absent, halfday, leave },
        payableUnits,
        gross,
        deduction: round2(Math.max(0, salary - gross)),
        netPay: gross,
        sourceRow: row,
      };
    });

    return rows.sort((a, b) => {
      const nameSort = String(a.employee?.name || '').localeCompare(String(b.employee?.name || ''));
      if (nameSort !== 0) return nameSort;
      return String(a.periodLabel || '').localeCompare(String(b.periodLabel || ''));
    });
  }, [reportData, viewType]);

  useEffect(() => {
    if (!payrollRows.length) {
      setSelectedRowId(null);
      return;
    }

    if (!selectedRowId) {
      setSelectedRowId(payrollRows[0].id);
      return;
    }

    if (!payrollRows.some((row) => String(row.id) === String(selectedRowId))) {
      setSelectedRowId(payrollRows[0].id);
    }
  }, [payrollRows, selectedRowId]);

  const selectedPayslip = useMemo(() => {
    if (!payrollRows.length) return null;
    return payrollRows.find((row) => String(row.id) === String(selectedRowId)) || payrollRows[0];
  }, [payrollRows, selectedRowId]);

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

    const headers =
      viewType === 'daily'
        ? ['Date', 'Employee Code', 'Employee', 'Branch', 'Status', 'Payable Units', 'Gross Pay', 'Net Pay']
        : ['Period', 'Employee Code', 'Employee', 'Branch', 'Present', 'Absent', 'Half Day', 'Leave', 'Payable Units', 'Gross Pay', 'Net Pay'];

    const rows =
      viewType === 'daily'
        ? payrollRows.map((row) => [
            row.periodLabel,
            row.employee?.employee_code || '-',
            row.employee?.name || '-',
            row.branch || '-',
            row.sourceRow?.status || '-',
            row.payableUnits,
            row.gross,
            row.netPay,
          ])
        : payrollRows.map((row) => [
            row.periodLabel,
            row.employee?.employee_code || '-',
            row.employee?.name || '-',
            row.branch || '-',
            row.statusCounts.present,
            row.statusCounts.absent,
            row.statusCounts.halfday,
            row.statusCounts.leave,
            row.payableUnits,
            row.gross,
            row.netPay,
          ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].map((r) => r.join(',')).join('\\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `Payroll_${viewType}_${startDate}_${endDate}.csv`;
    link.click();
  };

  const handlePrintPayslip = () => {
    if (!selectedPayslip) return;

    const title = `Payslip - ${selectedPayslip.employee?.name || 'Employee'}`;
    const period = `${viewType.toUpperCase()} | ${startDate} to ${endDate}`;
    const html = `\n      <html>\n        <head>\n          <title>${title}</title>\n          <style>\n            body { font-family: Inter, Arial, sans-serif; padding: 32px; color: #0f172a; }\n            .card { border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px; }\n            .title { font-size: 24px; font-weight: 800; margin: 0 0 8px; }\n            .muted { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: .12em; }\n            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 20px; }\n            .row { padding: 12px 0; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; gap: 12px; }\n            .label { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }\n            .value { font-weight: 700; }\n            .total { margin-top: 18px; padding-top: 18px; border-top: 2px solid #0f172a; font-size: 18px; font-weight: 800; }\n          </style>\n        </head>\n        <body>\n          <div class=\"card\">\n            <div class=\"muted\">WorkZen Payroll</div>\n            <h1 class=\"title\">Payslip</h1>\n            <div>${period}</div>\n            <div class=\"grid\">\n              <div><div class=\"label\">Employee</div><div class=\"value\">${selectedPayslip.employee?.name || '-'}</div></div>\n              <div><div class=\"label\">Code</div><div class=\"value\">${selectedPayslip.employee?.employee_code || '-'}</div></div>\n              <div><div class=\"label\">Branch</div><div class=\"value\">${selectedPayslip.branch || '-'}</div></div>\n              <div><div class=\"label\">Department</div><div class=\"value\">${selectedPayslip.department || '-'}</div></div>\n            </div>\n            <div class=\"row\"><span class=\"label\">Base Salary</span><span class=\"value\">${formatCurrency(selectedPayslip.employee?.salary)}</span></div>\n            <div class=\"row\"><span class=\"label\">Payable Units</span><span class=\"value\">${selectedPayslip.payableUnits}</span></div>\n            <div class=\"row\"><span class=\"label\">Gross Pay</span><span class=\"value\">${formatCurrency(selectedPayslip.gross)}</span></div>\n            <div class=\"row\"><span class=\"label\">Deduction</span><span class=\"value\">${formatCurrency(selectedPayslip.deduction)}</span></div>\n            <div class=\"total\">Net Pay: ${formatCurrency(selectedPayslip.netPay)}</div>\n          </div>\n          <script>\n            window.onload = function() { window.print(); window.close(); };\n          </script>\n        </body>\n      </html>\n    `;\n\n    const popup = window.open('', '_blank', 'width=900,height=900');\n    if (popup) {\n      popup.document.write(html);\n      popup.document.close();\n    }\n  };\n\n  return (\n    <div className=\"space-y-6 animate-in fade-in duration-700 pb-24 max-w-[1200px] mx-auto px-4\">\n      <div className=\"flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between\">\n        <div>\n          <p className=\"section-title\">Payroll Module</p>\n          <h2 className=\"title-text mt-1 flex items-center gap-3 text-[26px]\">\n            <Wallet className=\"h-7 w-7\" style={{ color: 'rgb(var(--color-primary))' }} />\n            Payroll\n          </h2>\n          <p className=\"mt-2 text-sm text-[rgb(var(--color-muted))]\">\n            Salary calculation is based on existing employee salary and attendance data. Standard working days are assumed to be 26 per month.\n          </p>\n        </div>\n\n        <div className=\"flex gap-3\">\n          <button onClick={exportCsv} className=\"btn-secondary\">\n            <Download size={18} /> Export CSV\n          </button>\n          <button onClick={handlePrintPayslip} disabled={!selectedPayslip} className=\"btn-primary\">\n            <Printer size={18} /> Print Payslip\n          </button>\n        </div>\n      </div>\n\n      <div className=\"grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4\">\n        <Card title=\"Total Payout\" value={formatCurrency(totalPayout)} icon={Wallet} />\n        <Card title=\"Employees Covered\" value={totalEmployees} icon={Users} />\n        <Card title=\"Payable Units\" value={totalPayableUnits} icon={Calendar} />\n        <Card title=\"Selected Net Pay\" value={formatCurrency(selectedPayslip?.netPay || 0)} icon={FileText} />\n      </div>\n\n      <Card title=\"Payroll Filters\" className=\"border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]\">\n        <div className=\"grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5\">\n          <div className=\"space-y-1.5\">\n            <label className=\"text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5\">\n              <Calendar size={12} /> View Type\n            </label>\n            <select value={viewType} onChange={(e) => setViewType(e.target.value)} className=\"input\">\n              <option value=\"daily\">Daily View</option>\n              <option value=\"weekly\">Weekly Summary</option>\n              <option value=\"monthly\">Monthly Aggregate</option>\n            </select>\n          </div>\n\n          <div className=\"space-y-1.5\">\n            <label className=\"text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5\">\n              <Calendar size={12} /> Date Range\n            </label>\n            <div className=\"flex gap-2\">\n              <input type=\"date\" value={startDate} onChange={(e) => setStartDate(e.target.value)} className=\"input\" />\n              <input type=\"date\" value={endDate} onChange={(e) => setEndDate(e.target.value)} className=\"input\" />\n            </div>\n          </div>\n\n          <div className=\"space-y-1.5\">\n            <label className=\"text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5\">\n              <Building size={12} /> Branch\n            </label>\n            <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)} className=\"input\">\n              <option value=\"ALL\">All Branches</option>\n              {masterUnits.map((u) => (\n                <option key={u.id} value={u.id}>\n                  {u.unit_name}\n                </option>\n              ))}\n            </select>\n          </div>\n\n          <div className=\"space-y-1.5\">\n            <label className=\"text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5\">\n              <Landmark size={12} /> Department\n            </label>\n            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className=\"input\">\n              <option value=\"ALL\">All Departments</option>\n              {masterDepts.map((d) => (\n                <option key={d.id} value={d.id}>\n                  {d.name}\n                </option>\n              ))}\n            </select>\n          </div>\n\n          <div className=\"space-y-1.5\">\n            <label className=\"text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5\">\n              <UserCircle size={12} /> Employee\n            </label>\n            <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)} className=\"input\">\n              <option value=\"ALL\">All Employees</option>\n              {masterEmps.map((e) => (\n                <option key={e.id} value={e.id}>\n                  {e.name} ({e.employee_code})\n                </option>\n              ))}\n            </select>\n          </div>\n        </div>\n\n        <button onClick={fetchPayroll} disabled={isLoading} className=\"btn-primary mt-6 w-full\">\n          {isLoading ? <Loader2 className=\"animate-spin\" size={18} /> : <span>Generate Payroll Report</span>}\n        </button>\n      </Card>\n\n      <Card className=\"overflow-hidden p-0 relative border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] min-h-[380px]\">\n        {isLoading && (\n          <div className=\"absolute inset-0 bg-white/60 backdrop-blur-[1px] z-20 flex items-center justify-center\">\n            <Loader2 className=\"animate-spin text-[#f59e0b]\" size={32} />\n          </div>\n        )}\n\n        <div className=\"overflow-x-auto\">\n          <table className=\"w-full text-left\">\n            <thead className=\"bg-slate-50/80\">\n              {viewType === 'daily' ? (\n                <tr>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Date</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Employee</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Branch</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Status</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Payable Units</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Gross Pay</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Action</th>\n                </tr>\n              ) : (\n                <tr>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Period</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Employee</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest\">Branch</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-emerald-500 uppercase tracking-widest\">Present</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-rose-500 uppercase tracking-widest\">Absent</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-blue-500 uppercase tracking-widest\">Half Day</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-amber-500 uppercase tracking-widest\">Leave</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-800 uppercase tracking-widest\">Gross Pay</th>\n                  <th className=\"px-8 py-5 text-[10px] font-black text-slate-800 uppercase tracking-widest\">Action</th>\n                </tr>\n              )}\n            </thead>\n\n            <tbody className=\"divide-y divide-slate-100\">\n              {payrollRows.length === 0 ? (\n                <tr>\n                  <td\n                    colSpan={viewType === 'daily' ? 7 : 9}\n                    className=\"py-24 text-center font-black text-slate-300 uppercase tracking-widest text-xs italic\"\n                  >\n                    No payroll data found for current query\n                  </td>\n                </tr>\n              ) : (\n                payrollRows.map((row) => (\n                  <tr\n                    key={row.id}\n                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${\n                      String(selectedRowId) === String(row.id) ? 'bg-[#f59e0b]/10' : ''\n                    }`}\n                    onClick={() => setSelectedRowId(row.id)}\n                  >\n                    {viewType === 'daily' ? (\n                      <>\n                        <td className=\"px-8 py-5 text-[11px] font-bold text-slate-500\">{row.periodLabel}</td>\n                        <td className=\"px-8 py-5\">\n                          <div className=\"flex flex-col\">\n                            <span className=\"font-black text-slate-900 text-[13px]\">{row.employee?.name}</span>\n                            <span className=\"text-[10px] text-slate-400 font-bold uppercase tracking-tighter\">\n                              {row.employee?.employee_code}\n                            </span>\n                          </div>\n                        </td>\n                        <td className=\"px-8 py-5 text-[11px] font-bold text-slate-500\">{row.branch}</td>\n                        <td className=\"px-8 py-5\">\n                          <span\n                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${\n                              row.sourceRow?.status === 'present'\n                                ? 'bg-emerald-50 text-emerald-600'\n                                : row.sourceRow?.status === 'absent'\n                                  ? 'bg-rose-50 text-rose-600'\n                                  : row.sourceRow?.status === 'ot'\n                                    ? 'bg-purple-50 text-purple-600'\n                                    : 'bg-blue-50 text-blue-600'\n                            }`}\n                          >\n                            {row.sourceRow?.status}\n                          </span>\n                        </td>\n                        <td className=\"px-8 py-5 font-black text-slate-900 text-sm\">{row.payableUnits}</td>\n                        <td className=\"px-8 py-5 font-black text-slate-900 text-sm\">{formatCurrency(row.gross)}</td>\n                        <td className=\"px-8 py-5\">\n                          <button\n                            type=\"button\"\n                            className=\"text-[11px] font-bold text-violet-600\"\n                            onClick={(e) => {\n                              e.stopPropagation();\n                              setSelectedRowId(row.id);\n                            }}\n                          >\n                            Payslip\n                          </button>\n                        </td>\n                      </>\n                    ) : (\n                      <>\n                        <td className=\"px-8 py-5 text-[11px] font-bold text-slate-500\">{row.periodLabel}</td>\n                        <td className=\"px-8 py-5\">\n                          <div className=\"flex flex-col\">\n                            <span className=\"font-black text-slate-900 text-[13px]\">{row.employee?.name}</span>\n                            <span className=\"text-[10px] text-slate-400 font-bold uppercase tracking-tighter\">\n                              {row.employee?.employee_code}\n                            </span>\n                          </div>\n                        </td>\n                        <td className=\"px-8 py-5 text-[11px] font-bold text-slate-500\">{row.branch}</td>\n                        <td className=\"px-8 py-5 font-black text-emerald-600 text-sm\">{row.statusCounts.present}</td>\n                        <td className=\"px-8 py-5 font-black text-rose-600 text-sm\">{row.statusCounts.absent}</td>\n                        <td className=\"px-8 py-5 font-black text-[#f59e0b] text-sm\">{row.statusCounts.halfday}</td>\n                        <td className=\"px-8 py-5 font-black text-amber-600 text-sm\">{row.statusCounts.leave}</td>\n                        <td className=\"px-8 py-5 font-black text-slate-900 text-sm\">{formatCurrency(row.gross)}</td>\n                        <td className=\"px-8 py-5\">\n                          <button\n                            type=\"button\"\n                            className=\"text-[11px] font-bold text-violet-600\"\n                            onClick={(e) => {\n                              e.stopPropagation();\n                              setSelectedRowId(row.id);\n                            }}\n                          >\n                            Payslip\n                          </button>\n                        </td>\n                      </>\n                    )}\n                  </tr>\n                ))\n              )}\n            </tbody>\n          </table>\n        </div>\n      </Card>\n\n      <Card title=\"Individual Payslip\" className=\"border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]\">\n        {!selectedPayslip ? (\n          <p className=\"text-sm text-slate-500\">Select an employee row to preview the payslip.</p>\n        ) : (\n          <div className=\"grid gap-6 lg:grid-cols-[1.1fr_0.9fr]\">\n            <div className=\"space-y-4\">\n              <div className=\"rounded-[22px] bg-violet-50 p-5\">\n                <p className=\"text-[10px] font-black uppercase tracking-[0.2em] text-violet-500\">Employee</p>\n                <h3 className=\"mt-1 text-[22px] font-black text-slate-900\">{selectedPayslip.employee?.name}</h3>\n                <p className=\"text-sm text-slate-500\">{selectedPayslip.employee?.employee_code}</p>\n              </div>\n\n              <div className=\"grid grid-cols-2 gap-3\">\n                <div className=\"rounded-2xl border border-slate-100 p-4\">\n                  <p className=\"text-[10px] font-black uppercase tracking-[0.18em] text-slate-400\">Base Salary</p>\n                  <p className=\"mt-2 text-[22px] font-black text-slate-900\">{formatCurrency(selectedPayslip.employee?.salary)}</p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-100 p-4\">\n                  <p className=\"text-[10px] font-black uppercase tracking-[0.18em] text-slate-400\">Payable Units</p>\n                  <p className=\"mt-2 text-[22px] font-black text-slate-900\">{selectedPayslip.payableUnits}</p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-100 p-4\">\n                  <p className=\"text-[10px] font-black uppercase tracking-[0.18em] text-slate-400\">Gross Pay</p>\n                  <p className=\"mt-2 text-[22px] font-black text-emerald-600\">{formatCurrency(selectedPayslip.gross)}</p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-100 p-4\">\n                  <p className=\"text-[10px] font-black uppercase tracking-[0.18em] text-slate-400\">Net Pay</p>\n                  <p className=\"mt-2 text-[22px] font-black text-[#f59e0b]\">{formatCurrency(selectedPayslip.netPay)}</p>\n                </div>\n              </div>\n            </div>\n\n            <div className=\"rounded-[22px] border border-slate-100 p-5\">\n              <div className=\"flex items-center justify-between\">\n                <div>\n                  <p className=\"text-[10px] font-black uppercase tracking-[0.2em] text-slate-400\">Payslip Summary</p>\n                  <h4 className=\"mt-1 text-[18px] font-black text-slate-900\">Attendance-based payout</h4>\n                </div>\n                <Wallet className=\"h-8 w-8 text-[#f59e0b]\" />\n              </div>\n\n              <div className=\"mt-5 space-y-3\">\n                <div className=\"flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3\">\n                  <span className=\"text-sm font-medium text-slate-500\">Present</span>\n                  <span className=\"font-black text-emerald-600\">{selectedPayslip.statusCounts.present}</span>\n                </div>\n                <div className=\"flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3\">\n                  <span className=\"text-sm font-medium text-slate-500\">Absent</span>\n                  <span className=\"font-black text-rose-600\">{selectedPayslip.statusCounts.absent}</span>\n                </div>\n                <div className=\"flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3\">\n                  <span className=\"text-sm font-medium text-slate-500\">Half Day</span>\n                  <span className=\"font-black text-[#f59e0b]\">{selectedPayslip.statusCounts.halfday}</span>\n                </div>\n                <div className=\"flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3\">\n                  <span className=\"text-sm font-medium text-slate-500\">Deduction</span>\n                  <span className=\"font-black text-slate-900\">{formatCurrency(selectedPayslip.deduction)}</span>\n                </div>\n              </div>\n            </div>\n          </div>\n        )}\n      </Card>\n    </div>\n  );\n};\n\nexport default PayrollPage;
