import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Building,
  Calendar,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Loader2,
  Plus,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { attendanceApi, employeesApi, masterApi, payrollApi } from '../services/attendance.api';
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

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatShortDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const parseDateSafe = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getPayrollBucket = (row, mode, startDate, fallbackIndex) => {
  const sourceDate = parseDateSafe(row?.sourceRow?.date || row?.periodLabel);

  if (mode === 'weekly') {
    if (sourceDate) {
      const start = parseDateSafe(startDate) || sourceDate;
      const weekNumber = Math.max(1, Math.floor((sourceDate - start) / (7 * 24 * 60 * 60 * 1000)) + 1);
      return { label: `Week ${weekNumber}`, order: weekNumber };
    }
    return { label: row?.periodLabel || `Week ${fallbackIndex + 1}`, order: fallbackIndex + 1 };
  }

  if (sourceDate) {
    const label = sourceDate.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    return { label, order: sourceDate.getFullYear() * 12 + sourceDate.getMonth() };
  }

  return { label: row?.periodLabel || `Period ${fallbackIndex + 1}`, order: fallbackIndex + 1 };
};

const loadScript = (src) =>
  new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });

const getPayableUnitsFromDailyStatus = (status) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'present' || normalized === 'ot') return 1;
  if (normalized === 'hf' || normalized === 'halfday' || normalized === 'half_day') return 0.5;
  return 0;
};

const PayrollModule = () => {
  const [viewType, setViewType] = useState('monthly');
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterUnit, setFilterUnit] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterEmp, setFilterEmp] = useState('ALL');
  const [employeeStatusFilter, setEmployeeStatusFilter] = useState('ALL');
  const [employeeRoleFilter, setEmployeeRoleFilter] = useState('ALL');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [chartMode, setChartMode] = useState('monthly');

  const [masterUnits, setMasterUnits] = useState([]);
  const [masterDepts, setMasterDepts] = useState([]);
  const [masterEmps, setMasterEmps] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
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
      const otHours = toNumber(row.ot_hours);
      
      // Payable units = days worked + (OT hours / 8) [assuming 8h shift]
      // Or just sum days if OT is handled separately. 
      // The user wants: "If ot_status !== APPROVED, ot_hours = 0"
      const payableUnits = present + (halfday * 0.5) + (otHours / 8); 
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

    if (!selectedRowId || !payrollRows.some((row) => String(row.id) === String(selectedRowId))) {
      setSelectedRowId(payrollRows[0].id);
    }
  }, [payrollRows, selectedRowId]);

  const selectedPayslip = useMemo(() => {
    if (!payrollRows.length) return null;
    return payrollRows.find((row) => String(row.id) === String(selectedRowId)) || payrollRows[0];
  }, [payrollRows, selectedRowId]);

  const employeePayrollRows = useMemo(() => {
    const map = new Map();

    const ensureRow = (employee = {}, fallback = {}) => {
      const employeeId = employee.id || fallback.employeeId || fallback.employee_id;
      const key = String(employeeId || employee.employee_code || employee.username || employee.name || fallback.id || fallback.employee_code || fallback.name);

      if (!map.has(key)) {
        map.set(key, {
          key,
          employeeId,
          name: employee.name || fallback.name || '-',
          employeeCode: employee.employee_code || fallback.employee_code || '-',
          role: employee.designation?.name || employee.role || employee.user?.role || fallback.role || 'Employee',
          status: String(employee.status || (employee.is_active === false ? 'INACTIVE' : 'ACTIVE')).toUpperCase(),
          salary: toNumber(employee.salary ?? fallback.salary),
          joiningDate: employee.joining_date || fallback.joining_date || startDate,
          periodStart: startDate,
          periodEnd: endDate,
          totalPaidThisYear: 0,
          employee,
        });
      }

      return map.get(key);
    };

    masterEmps.forEach((employee) => {
      ensureRow(employee);
    });

    payrollRows.forEach((row) => {
      const employee = row.employee || {};
      const current = ensureRow(employee, row);
      current.name = employee.name || current.name;
      current.employeeCode = employee.employee_code || current.employeeCode;
      current.role = employee.designation?.name || employee.role || current.role || 'Employee';
      current.status = String(employee.status || current.status || 'ACTIVE').toUpperCase();
      current.salary = toNumber(employee.salary || current.salary);
      current.totalPaidThisYear += toNumber(row.netPay);
      current.periodStart = current.periodStart || row.periodLabel;
      current.periodEnd = row.periodLabel || current.periodEnd;
      current.employee = employee;
    });

    return Array.from(map.values()).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  }, [masterEmps, payrollRows, startDate, endDate]);

  const roleTypeOptions = useMemo(() => {
    return Array.from(new Set(employeePayrollRows.map((row) => row.role).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }, [employeePayrollRows]);

  const visibleEmployeePayrollRows = useMemo(() => {
    const search = employeeSearch.trim().toLowerCase();

    return employeePayrollRows.filter((row) => {
      const statusMatch = employeeStatusFilter === 'ALL' || row.status === employeeStatusFilter;
      const roleMatch = employeeRoleFilter === 'ALL' || row.role === employeeRoleFilter;
      const searchMatch =
        !search ||
        [row.name, row.employeeCode, row.role, row.status, row.joiningDate]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(search));

      return statusMatch && roleMatch && searchMatch;
    });
  }, [employeePayrollRows, employeeStatusFilter, employeeRoleFilter, employeeSearch]);

  const monthlySalaryTotal = useMemo(
    () => round2(visibleEmployeePayrollRows.reduce((sum, row) => sum + toNumber(row.salary), 0)),
    [visibleEmployeePayrollRows]
  );

  const salaryPaidThisYear = useMemo(
    () => round2(visibleEmployeePayrollRows.reduce((sum, row) => sum + toNumber(row.totalPaidThisYear), 0)),
    [visibleEmployeePayrollRows]
  );

  const yearlySalaryBill = useMemo(() => round2(monthlySalaryTotal * 12), [monthlySalaryTotal]);

  const remainingSalary = useMemo(
    () => round2(Math.max(yearlySalaryBill - salaryPaidThisYear, 0)),
    [yearlySalaryBill, salaryPaidThisYear]
  );

  const cashReserves = useMemo(
    () => round2(Math.max(remainingSalary + monthlySalaryTotal * 2, 0)),
    [remainingSalary, monthlySalaryTotal]
  );

  const chartData = useMemo(() => {
    const buckets = new Map();

    payrollRows.forEach((row, index) => {
      const { label, order } = getPayrollBucket(row, chartMode, startDate, index);
      if (!buckets.has(label)) {
        buckets.set(label, { label, value: 0, order });
      }
      buckets.get(label).value += toNumber(row.netPay);
    });

    return Array.from(buckets.values())
      .sort((a, b) => a.order - b.order)
      .slice(0, 8);
  }, [payrollRows, chartMode, startDate]);

  const chartSeries = useMemo(() => {
    if (!chartData.length) return null;

    const width = 360;
    const height = 180;
    const paddingX = 20;
    const paddingY = 18;
    const maxValue = Math.max(...chartData.map((item) => item.value), 1);

    const points = chartData.map((item, index) => {
      const x = chartData.length === 1 ? width / 2 : paddingX + (index * (width - paddingX * 2)) / (chartData.length - 1);
      const y = height - paddingY - (item.value / maxValue) * (height - paddingY * 2);
      return { ...item, x, y };
    });

    const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

    return { points, path, width, height, maxValue };
  }, [chartData]);

  const totalPayout = useMemo(
    () => round2(visibleEmployeePayrollRows.reduce((sum, row) => sum + (row.totalPaidThisYear || 0), 0)),
    [visibleEmployeePayrollRows]
  );
  const totalEmployees = useMemo(
    () => visibleEmployeePayrollRows.length,
    [visibleEmployeePayrollRows]
  );
  const totalPayableUnits = useMemo(
    () => round2(payrollRows.reduce((sum, row) => sum + (row.payableUnits || 0), 0)),
    [payrollRows]
  );

  const exportPdf = async () => {
    if (!payrollRows.length) return;

    try {
      await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
      await loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js');

      const JsPDF = window.jspdf?.jsPDF;
      if (!JsPDF || typeof window.jspdf?.jsPDF !== 'function') {
        throw new Error('jsPDF not available');
      }

      const doc = new JsPDF('p', 'mm', 'a4');
      const title = 'Payroll Report';

      doc.setFontSize(16);
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(`Period: ${startDate} to ${endDate}`, 14, 21);
      doc.text(`View: ${viewType.toUpperCase()}`, 14, 26);

      const head =
        viewType === 'daily'
          ? [['Date', 'Employee', 'Branch', 'Status', 'Payable', 'Gross Pay', 'Net Pay']]
          : [['Period', 'Employee', 'Branch', 'Present', 'Absent', 'Half Day', 'Leave', 'Gross Pay', 'Net Pay']];

      const body =
        viewType === 'daily'
          ? payrollRows.map((row) => [
              row.periodLabel,
              `${row.employee?.name || '-'} (${row.employee?.employee_code || '-'})`,
              row.branch || '-',
              row.sourceRow?.status || '-',
              String(row.payableUnits),
              formatCurrency(row.gross),
              formatCurrency(row.netPay),
            ])
          : payrollRows.map((row) => [
              row.periodLabel,
              `${row.employee?.name || '-'} (${row.employee?.employee_code || '-'})`,
              row.branch || '-',
              String(row.statusCounts.present),
              String(row.statusCounts.absent),
              String(row.statusCounts.halfday),
              String(row.statusCounts.leave),
              formatCurrency(row.gross),
              formatCurrency(row.netPay),
            ]);

      const primaryRgb = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').split(',').map(n => parseInt(n.trim()));
      
      doc.autoTable({
        startY: 32,
        head,
        body,
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: primaryRgb.length === 3 ? primaryRgb : [124, 58, 237] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });

      doc.save('payroll-report.pdf');
    } catch (err) {
      console.error('PDF export failed', err);
      toast.error('PDF export failed');
    }
  };

  const handlePublish = async () => {
    if (!payrollRows.length) {
      toast.error('No payroll data to publish');
      return;
    }
    
    setIsPublishing(true);
    try {
      const payslips = payrollRows.map((row) => ({
        employee_id: row.employeeId,
        gross: row.gross,
        deductions: row.deduction,
        net: row.netPay,
      }));

      const res = await payrollApi.publishPayroll({
        period_start: startDate,
        period_end: endDate,
        payslips
      });

      if (res.data?.success) {
        toast.success('Payroll published to employees successfully!');
      } else {
        toast.error(res.data?.message || 'Failed to publish payroll');
      }
    } catch (error) {
      console.error('Publish error', error);
      toast.error(error.response?.data?.message || 'Failed to publish payroll');
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePrintPayslip = () => {
    if (!selectedPayslip) return;

    const title = `Payslip - ${selectedPayslip.employee?.name || 'Employee'}`;
    const period = `${viewType.toUpperCase()} | ${startDate} to ${endDate}`;
    const companyName = 'WorkZen';
    const companySubtitle = 'Xtown Technologies Pvt Ltd';
    const employeeName = escapeHtml(selectedPayslip.employee?.name || '-');
    const employeeCode = escapeHtml(selectedPayslip.employee?.employee_code || '-');
    const branch = escapeHtml(selectedPayslip.branch || '-');
    const department = escapeHtml(selectedPayslip.department || '-');
    const baseSalary = formatCurrency(selectedPayslip.employee?.salary);
    const payableUnits = escapeHtml(selectedPayslip.payableUnits);
    const grossPay = formatCurrency(selectedPayslip.gross);
    const deduction = formatCurrency(selectedPayslip.deduction);
    const netPay = formatCurrency(selectedPayslip.netPay);
    const html = `
      <html>
        <head>
          <title>${title}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              font-family: Inter, Arial, sans-serif;
              color: #0f172a;
              background: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .page {
              width: 100%;
              min-height: 277mm;
              margin: 0 auto;
              padding: 16px;
              background: #ffffff;
            }
            .payslip {
              width: 100%;
              min-height: 128mm;
              padding: 16px;
              border: 1px solid #e5e7eb;
              border-radius: 8px;
              background: #ffffff;
              display: flex;
              flex-direction: column;
            }
            .payslip-header {
              text-align: center;
              border-bottom: 1px solid #ddd;
              padding-bottom: 10px;
              margin-bottom: 12px;
            }
            .company-name {
              font-size: 16px;
              font-weight: 700;
              margin: 0;
            }
            .company-subtitle {
              margin-top: 4px;
              font-size: 11px;
              color: #64748b;
            }
            .payslip-title {
              margin-top: 10px;
              font-size: 14px;
              font-weight: 600;
            }
            .meta {
              margin-top: 4px;
              font-size: 11px;
              color: #64748b;
            }
            .details {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 8px 12px;
              font-size: 12px;
              margin-top: 12px;
            }
            .detail {
              padding: 6px 0;
            }
            .detail-label {
              display: block;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: .08em;
              color: #64748b;
              margin-bottom: 2px;
            }
            .detail-value {
              font-weight: 700;
              word-break: break-word;
            }
            .table {
              width: 100%;
              margin-top: 12px;
              border-collapse: collapse;
              font-size: 12px;
            }
            .table th, .table td {
              border-bottom: 1px solid #eee;
              padding: 6px;
              text-align: left;
              vertical-align: top;
            }
            .table th {
              background: #f8fafc;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: .08em;
              color: #64748b;
            }
            .summary {
              margin-top: 10px;
              padding-top: 10px;
              border-top: 1px solid #e5e7eb;
            }
            .total {
              margin-top: 8px;
              font-weight: 600;
              display: flex;
              justify-content: space-between;
              gap: 12px;
              font-size: 12px;
            }
            .net-pay {
              font-size: 14px;
              font-weight: 700;
            }
            .footer {
              margin-top: auto;
              padding-top: 10px;
              font-size: 10px;
              text-align: center;
              color: #888;
            }
            .cut-line {
              margin: 10mm 0;
              border-top: 1px dashed #cbd5e1;
            }
            .no-print {
              display: none !important;
            }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="payslip">
              <div class="payslip-header">
                <h1 class="company-name">${companyName}</h1>
                <div class="company-subtitle">${companySubtitle}</div>
                <div class="payslip-title">Payslip</div>
                <div class="meta">${escapeHtml(period)}</div>
              </div>

              <div class="details">
                <div class="detail">
                  <span class="detail-label">Employee</span>
                  <div class="detail-value">${employeeName}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Employee Code</span>
                  <div class="detail-value">${employeeCode}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Branch</span>
                  <div class="detail-value">${branch}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Department</span>
                  <div class="detail-value">${department}</div>
                </div>
              </div>

              <table class="table">
                <thead>
                  <tr>
                    <th>Earnings / Deductions</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Base Salary</td>
                    <td>${baseSalary}</td>
                  </tr>
                  <tr>
                    <td>Payable Units</td>
                    <td>${payableUnits}</td>
                  </tr>
                  <tr>
                    <td>Gross Pay</td>
                    <td>${grossPay}</td>
                  </tr>
                  <tr>
                    <td>Deduction</td>
                    <td>${deduction}</td>
                  </tr>
                </tbody>
              </table>

              <div class="summary">
                <div class="total">
                  <span>Net Pay</span>
                  <span class="net-pay">${netPay}</span>
                </div>
              </div>

              <div class="footer">Generated by WorkZen | Powered by Xtown Technologies Pvt Ltd</div>
            </div>
            <div class="cut-line"></div>
            <div class="payslip" aria-hidden="true">
              <div class="payslip-header">
                <h1 class="company-name">${companyName}</h1>
                <div class="company-subtitle">${companySubtitle}</div>
                <div class="payslip-title">Payslip Copy</div>
                <div class="meta">${escapeHtml(period)}</div>
              </div>
              <div class="details">
                <div class="detail">
                  <span class="detail-label">Employee</span>
                  <div class="detail-value">${employeeName}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Employee Code</span>
                  <div class="detail-value">${employeeCode}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Branch</span>
                  <div class="detail-value">${branch}</div>
                </div>
                <div class="detail">
                  <span class="detail-label">Department</span>
                  <div class="detail-value">${department}</div>
                </div>
              </div>
              <table class="table">
                <thead>
                  <tr>
                    <th>Earnings / Deductions</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Base Salary</td>
                    <td>${baseSalary}</td>
                  </tr>
                  <tr>
                    <td>Payable Units</td>
                    <td>${payableUnits}</td>
                  </tr>
                  <tr>
                    <td>Gross Pay</td>
                    <td>${grossPay}</td>
                  </tr>
                  <tr>
                    <td>Deduction</td>
                    <td>${deduction}</td>
                  </tr>
                </tbody>
              </table>
              <div class="summary">
                <div class="total">
                  <span>Net Pay</span>
                  <span class="net-pay">${netPay}</span>
                </div>
              </div>
            </div>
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
    <div className="layout-wrapper page-stack overflow-x-hidden">
      <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-[0_10px_30px_rgba(15,23,42,0.06)] sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <button className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200">
                    My Payroll
                  </button>
                  <button className="rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm transition" style={{ background: 'var(--primary-gradient)' }}>
                    Team Payroll
                  </button>
                </div>
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Payroll</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Team Payroll</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Clean payroll workspace for tracking salaries, paid amounts, and team-wise compensation without changing the current payroll data flow.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={exportPdf}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  Export PDF
                </button>
                <button
                  onClick={handlePublish}
                  disabled={isPublishing || isLoading || !payrollRows.length}
                  className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-600 hover:-translate-y-0.5 disabled:opacity-50 active:translate-y-0"
                >
                  {isPublishing ? <Loader2 className="animate-spin" size={16} /> : null}
                  Publish to Employees
                </button>
              </div>
            </div>
          </div>

          <div className="filter-container w-full max-w-full rounded-xl border border-slate-100 bg-white p-3 shadow-[0_10px_30px_rgba(15,23,42,0.06)] sm:p-4">
            <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs text-gray-500">Status</label>
                <select
                  className="h-10 w-full rounded-lg border px-3"
                  value={employeeStatusFilter}
                  onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                >
                  <option value="ALL">All</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-gray-500">Role Type</label>
                <select
                  className="h-10 w-full rounded-lg border px-3"
                  value={employeeRoleFilter}
                  onChange={(e) => setEmployeeRoleFilter(e.target.value)}
                >
                  <option value="ALL">All Roles</option>
                  {roleTypeOptions.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full md:col-span-2 lg:col-span-2">
                <label className="mb-1 block text-xs text-gray-500">Search</label>
                <div className="relative w-full">
                  <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    placeholder="Search employee, code, or role"
                    className="h-10 w-full rounded-lg border px-4 pl-12 text-sm leading-tight"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-gray-500">Start Date</label>
                <input
                  type="date"
                  className="h-10 w-full rounded-lg border px-3"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-gray-500">End Date</label>
                <input
                  type="date"
                  className="h-10 w-full rounded-lg border px-3"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div className="w-full md:col-span-2 lg:col-span-4">
                <button onClick={fetchPayroll} disabled={isLoading} className="btn-primary w-full shadow-lg">
                  {isLoading ? <Loader2 className="animate-spin" size={18} /> : <span>Generate Payroll Report</span>}
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
            <div className="table-container overflow-x-auto">
              <table className="w-full min-w-full md:min-w-[760px] border-collapse bg-white">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Name</th>
                    <th className="hidden md:table-cell px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Start Date</th>
                    <th className="hidden md:table-cell px-4 py-3 text-left text-[12px] font-semibold text-slate-500">End Date</th>
                    <th className="hidden lg:table-cell px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Role</th>
                    <th className="px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Salary</th>
                    <th className="hidden lg:table-cell px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Total Paid This Year</th>
                    <th className="px-4 py-3 text-left text-[12px] font-semibold text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-14 text-center text-sm text-slate-500">
                        Loading payroll data...
                      </td>
                    </tr>
                  ) : visibleEmployeePayrollRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-14 text-center text-sm text-slate-500">
                        No employees found for the current filters.
                      </td>
                    </tr>
                  ) : (
                    visibleEmployeePayrollRows.map((row) => (
                      <tr key={row.key} className="border-t border-slate-100 transition hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">{row.name}</span>
                            <span className="text-xs text-slate-400">{row.employeeCode}</span>
                          </div>
                        </td>
                        <td className="hidden md:table-cell px-4 py-3 text-sm text-slate-600">{formatShortDate(row.joiningDate || startDate)}</td>
                        <td className="hidden md:table-cell px-4 py-3 text-sm text-slate-600">{formatShortDate(endDate)}</td>
                        <td className="hidden lg:table-cell px-4 py-3 text-sm text-slate-600">{row.role}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900">{formatCurrency(row.salary)}</td>
                        <td className="hidden lg:table-cell px-4 py-3 text-sm font-semibold text-slate-900">{formatCurrency(row.totalPaidThisYear)}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ${
                              row.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">Paid salaries</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">Salary trend</h3>
              </div>
              <select value={chartMode} onChange={(e) => setChartMode(e.target.value)} className="input min-w-[140px]">
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            <div className="mt-4 rounded-3xl bg-slate-50 p-3">
              {!chartSeries?.points?.length ? (
                <div className="flex h-[220px] items-center justify-center text-sm text-slate-500">No chart data available</div>
              ) : (
                <svg viewBox={`0 0 ${chartSeries.width} ${chartSeries.height}`} className="h-[220px] w-full">
                  <defs>
                    <linearGradient id="payrollLine" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--color-primary))" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="rgb(var(--color-primary))" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[0, 1, 2, 3].map((tick) => {
                    const y = 18 + tick * ((chartSeries.height - 36) / 3);
                    return <line key={tick} x1="20" y1={y} x2={chartSeries.width - 20} y2={y} stroke="#e2e8f0" strokeDasharray="4 6" />;
                  })}
                  <path
                    d={`M 20 ${chartSeries.height - 18} L ${chartSeries.path.slice(2)} L ${chartSeries.width - 20} ${chartSeries.height - 18} Z`}
                    fill="url(#payrollLine)"
                  />
                  <path d={chartSeries.path} fill="none" stroke="rgb(var(--color-primary))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  {chartSeries.points.map((point) => (
                    <g key={point.label}>
                      <circle cx={point.x} cy={point.y} r="4.5" fill="#ffffff" stroke="rgb(var(--color-primary))" strokeWidth="2" />
                      <circle cx={point.x} cy={point.y} r="2" fill="rgb(var(--color-primary))" />
                    </g>
                  ))}
                </svg>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl px-4 py-3" style={{ backgroundColor: 'rgba(var(--color-primary), 0.08)' }}>
              <div className="flex items-center gap-3">
                <div className="rounded-full p-2 text-white" style={{ backgroundColor: 'rgb(var(--color-primary))' }}>
                  <TrendingUp size={16} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Total monthly salary</p>
                  <p className="text-xs text-slate-500">Current filtered payroll base</p>
                </div>
              </div>
              <p className="text-sm font-bold" style={{ color: 'rgb(var(--color-primary))' }}>{formatCurrency(monthlySalaryTotal)}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );

};

export default PayrollModule;
