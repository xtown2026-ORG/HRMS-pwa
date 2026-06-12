import React, { useEffect, useState } from 'react';
import { Wallet, Loader2, FileText, Printer, Calendar } from 'lucide-react';
import { payrollApi } from '../services/attendance.api';
import { getStoredUser } from '../utils/storage';
import { toast } from 'react-hot-toast';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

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

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const EmployeePayrollPage = () => {
  const [payslips, setPayslips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const user = getStoredUser();

  useEffect(() => {
    const fetchPayslips = async () => {
      try {
        const res = await payrollApi.getMyPayslips();
        if (res.data?.success) {
          setPayslips(res.data.data || []);
          if (res.data.data?.length > 0) {
            setSelectedPayslip(res.data.data[0]);
          }
        }
      } catch (err) {
        console.error('Error fetching payslips', err);
        toast.error('Failed to load payslips');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPayslips();
  }, []);

  const handlePrintPayslip = (payslip) => {
    if (!payslip) return;

    const title = `Payslip - ${payslip.employee?.name || user?.name || 'Employee'}`;
    const period = `${formatShortDate(payslip.payrollRun?.period_start)} to ${formatShortDate(payslip.payrollRun?.period_end)}`;
    const companyName = 'WorkZen';
    const companySubtitle = 'Xtown Technologies Pvt Ltd';
    const employeeName = escapeHtml(`${payslip.employee?.name ?? ''} ${payslip.employee?.surname ?? ''}`.trim() || user?.name || '-');
    const employeeCode = escapeHtml(payslip.employee?.employee_code || user?.employee_code || '-');
    const branch = escapeHtml(payslip.employee?.unit?.unit_name || '-');
    const department = escapeHtml(payslip.employee?.department?.name || '-');
    const grossPay = formatCurrency(payslip.gross);
    const deduction = formatCurrency(payslip.deductions);
    const netPay = formatCurrency(payslip.net || (Number(payslip.gross) - Number(payslip.deductions)));

    const html = `
      <html>
        <head>
          <title>${title}</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            * { box-sizing: border-box; }
            body { font-family: Inter, Arial, sans-serif; color: #0f172a; }
            .payslip { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
            .payslip-header { text-align: center; border-bottom: 1px solid #ddd; padding-bottom: 10px; margin-bottom: 12px; }
            .company-name { font-size: 16px; font-weight: 700; margin: 0; }
            .company-subtitle { font-size: 11px; color: #64748b; }
            .payslip-title { margin-top: 10px; font-size: 14px; font-weight: 600; }
            .meta { font-size: 11px; color: #64748b; }
            .details { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; font-size: 12px; margin-top: 12px; }
            .detail-label { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; }
            .detail-value { font-weight: 700; }
            .table { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 12px; }
            .table th, .table td { border-bottom: 1px solid #eee; padding: 6px; text-align: left; }
            .table th { background: #f8fafc; font-size: 10px; text-transform: uppercase; color: #64748b; }
            .summary { margin-top: 10px; padding-top: 10px; border-top: 1px solid #e5e7eb; }
            .total { font-weight: 600; display: flex; justify-content: space-between; font-size: 12px; }
            .net-pay { font-size: 14px; font-weight: 700; }
          </style>
        </head>
        <body>
          <div class="payslip">
            <div class="payslip-header">
              <h1 class="company-name">${companyName}</h1>
              <div class="company-subtitle">${companySubtitle}</div>
              <div class="payslip-title">Payslip</div>
              <div class="meta">${escapeHtml(period)}</div>
            </div>
            <div class="details">
              <div><span class="detail-label">Employee</span><div class="detail-value">${employeeName}</div></div>
              <div><span class="detail-label">Employee Code</span><div class="detail-value">${employeeCode}</div></div>
              <div><span class="detail-label">Branch</span><div class="detail-value">${branch}</div></div>
              <div><span class="detail-label">Department</span><div class="detail-value">${department}</div></div>
            </div>
            <table class="table">
              <thead><tr><th>Earnings / Deductions</th><th>Amount</th></tr></thead>
              <tbody>
                <tr><td>Gross Pay</td><td>${grossPay}</td></tr>
                <tr><td>Deductions</td><td>${deduction}</td></tr>
              </tbody>
            </table>
            <div class="summary">
              <div class="total"><span>Net Pay</span><span class="net-pay">${netPay}</span></div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); window.close(); };</script>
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
    <div className="layout-wrapper page-stack overflow-x-hidden p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <button className="rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm" style={{ background: 'var(--primary-gradient)' }}>
              My Payroll
            </button>
          </div>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Payroll</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">My Payslips</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            View and download your monthly payslips as soon as they are published by HR.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-100 bg-white">
          <Loader2 className="animate-spin" style={{ color: 'rgb(var(--color-primary))' }} size={32} />
        </div>
      ) : payslips.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-slate-100 bg-white text-slate-500">
          <Wallet size={48} className="mb-4 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">No payslips available yet</p>
          <p className="text-sm">Your payslips will appear here once published by HR.</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-xl border border-slate-100 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)] overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
              <h3 className="font-semibold text-slate-800">Available Payslips</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {payslips.map((payslip) => (
                <div
                  key={payslip.id}
                  onClick={() => setSelectedPayslip(payslip)}
                  className={`flex cursor-pointer items-center justify-between p-6 transition hover:bg-slate-50 ${
                    selectedPayslip?.id === payslip.id ? 'border-l-4' : ''
                  }`}
                  style={selectedPayslip?.id === payslip.id ? { backgroundColor: 'rgba(var(--color-primary), 0.08)', borderLeftColor: 'rgb(var(--color-primary))' } : {}}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={
                      selectedPayslip?.id === payslip.id 
                        ? { backgroundColor: 'rgba(var(--color-primary), 0.15)', color: 'rgb(var(--color-primary))' } 
                        : { backgroundColor: 'rgb(241 245 249)', color: 'rgb(107 114 128)' }
                    }>
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">
                        {formatShortDate(payslip.payrollRun?.period_start)} - {formatShortDate(payslip.payrollRun?.period_end)}
                      </h4>
                      <p className="text-sm text-slate-500">Processed on {formatShortDate(payslip.payrollRun?.processed_at)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-slate-900">{formatCurrency(payslip.net)}</p>
                    <p className="text-xs font-semibold text-emerald-600">Net Pay</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedPayslip && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected Payslip</p>
                    <h3 className="mt-1 font-bold text-slate-900">
                      {formatShortDate(selectedPayslip.payrollRun?.period_start)}
                    </h3>
                  </div>
                  <button
                    onClick={() => handlePrintPayslip(selectedPayslip)}
                    className="flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-110 active:scale-95"
                    style={{ backgroundColor: 'rgba(var(--color-primary), 0.12)', color: 'rgb(var(--color-primary))' }}
                    title="Print Payslip"
                  >
                    <Printer size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">Gross Pay</p>
                    <p className="text-lg font-black text-slate-900">{formatCurrency(selectedPayslip.gross)}</p>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-4">
                    <p className="text-xs font-semibold text-rose-600">Deductions</p>
                    <p className="text-lg font-black text-rose-700">{formatCurrency(selectedPayslip.deductions)}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-4">
                    <p className="text-xs font-semibold text-emerald-700">Net Pay</p>
                    <p className="text-2xl font-black text-emerald-600">{formatCurrency(selectedPayslip.net)}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => handlePrintPayslip(selectedPayslip)}
                  className="btn-primary mt-6 flex w-full items-center justify-center gap-2 shadow-lg"
                >
                  <Printer size={18} /> Download / Print PDF
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmployeePayrollPage;
