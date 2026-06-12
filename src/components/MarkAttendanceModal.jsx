import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Search, X } from 'lucide-react';

const STATUS_OPTIONS = [
  { label: 'P', value: 'P', tone: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { label: 'A', value: 'A', tone: 'border-rose-200 bg-rose-50 text-rose-700' },
  { label: 'L', value: 'L', tone: 'border-amber-200 bg-amber-50 text-amber-700' },
  { label: 'OD', value: 'OD', tone: 'border-sky-200 bg-sky-50 text-sky-700' },
  { label: 'OT', value: 'OT', tone: 'border-violet-200 bg-violet-50 text-violet-700' },
];

const REASON_CODES = [
  { value: "DEVICE_ISSUE", label: "Device Issue" },
  { value: "MISSED_PUNCH", label: "Missed Punch" },
  { value: "ON_DUTY", label: "On-Duty" },
  { value: "SYSTEM_ERROR", label: "System Error" },
  { value: "OVERTIME_APPROVAL", label: "Overtime Approval" }
];

const DEFAULT_ENTRY = {
  status: 'P',
  inTime: '',
  outTime: '',
  otHours: '0',
  comment: '',
  reason_code: '',
};

const MarkAttendanceModal = ({
  isOpen,
  onClose,
  employees = [],
  initialEntries = {},
  onSave,
  isSaving = false,
}) => {
  const [search, setSearch] = useState('');
  const [attendanceMap, setAttendanceMap] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    const nextMap = {};
    employees.forEach((employee) => {
      nextMap[employee.id] = {
        ...DEFAULT_ENTRY,
        ...(initialEntries?.[employee.id] || {}),
      };
    });
    setAttendanceMap(nextMap);
    setSearch('');
  }, [employees, initialEntries, isOpen]);

  const displayEmployees = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const employeeList = Array.isArray(employees) ? employees : [];

    if (!normalizedSearch) return employeeList;

    return employeeList.filter((employee) => {
      const name = String(employee?.name || '').toLowerCase();
      const code = String(employee?.employee_code || employee?.code || '').toLowerCase();
      return name.includes(normalizedSearch) || code.includes(normalizedSearch);
    });
  }, [employees, search]);

  if (!isOpen) return null;

  const handleEntryChange = (employeeId, patch) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [employeeId]: {
        ...DEFAULT_ENTRY,
        ...(prev[employeeId] || {}),
        ...patch,
      },
    }));
  };

  const handleStatusChange = (employeeId, status) => {
    const employee = employees.find(e => e.id === employeeId);
    const nextPatch = { status };

    if (status === 'A') {
      nextPatch.inTime = '';
      nextPatch.outTime = '';
    } else {
      // Auto-fill times from ShiftType or fallback fields
      const st = employee?.shiftType?.start_time || employee?.shift_start || '09:00 AM';
      const et = employee?.shiftType?.end_time || employee?.shift_end || '06:00 PM';
      
      // Convert "09:00 AM" -> "09:00" and "06:00 PM" -> "18:00"
      const convertTo24h = (timeStr) => {
        if (!timeStr) return '';
        const [time, modifier] = timeStr.split(' ');
        let [hours, minutes] = time.split(':');
        if (hours === '12') hours = '00';
        if (modifier === 'PM') hours = parseInt(hours, 10) + 12;
        return `${String(hours).padStart(2, '0')}:${minutes}`;
      };

      nextPatch.inTime = convertTo24h(st);
      nextPatch.outTime = convertTo24h(et);
    }

    if (status === 'OT') {
      nextPatch.reason_code = 'OVERTIME_APPROVAL';
    }

    handleEntryChange(employeeId, nextPatch);
  };

  const handleSave = () => {
    if (typeof onSave !== 'function') return;

    const records = displayEmployees.map((employee) => ({
      employeeId: employee.id,
      unitId: employee.unit_id || employee.unit?.id || null,
      employeeName: employee.name || '',
      ...DEFAULT_ENTRY,
      ...(attendanceMap[employee.id] || {}),
    }));

    onSave(records);
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-3 sm:p-4">
      <div className="modal mx-auto flex max-h-[90vh] w-[95%] max-w-[420px] flex-col overflow-y-auto rounded-[16px] bg-[#ffffff] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.12)] sm:max-w-[560px] lg:max-w-4xl lg:p-0">
        <div className="mb-3 flex items-start justify-between gap-4 border-b border-[#e5e7eb] px-0 pb-4 pt-0 sm:px-6 sm:py-5">
          <div className="space-y-1">
            <p className="section-title">Attendance Control</p>
            <h2 className="title-text">Add Attendance Entry</h2>
            <p className="text-[14px] text-[#374151]">
              Mark status, set in and out time, and submit attendance in one clean workflow.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[10px] bg-[#f3f4f6] text-[#6b7280] transition hover:bg-[#e5e7eb]"
            aria-label="Close attendance modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-[#e5e7eb] px-0 py-4 sm:px-6">
          <label className="flex items-center gap-3 input-field group">
            <Search className="h-4 w-4 text-[#6b7280] group-focus-within:text-[#3b82f6]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee by name or code"
              className="w-full bg-transparent outline-none placeholder:text-[#6b7280]"
            />
          </label>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-0 py-5 sm:px-6">
          {displayEmployees.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#e5e7eb] bg-[#f9fafb] p-4 text-center text-[14px] text-[#6b7280]">
              No employees match the current search.
            </div>
          ) : (
            displayEmployees.map((employee) => {
              const entry = attendanceMap[employee.id] || DEFAULT_ENTRY;
              const isAbsent = entry.status === 'A';

              return (
                <div
                  key={employee.id}
                  className="card p-4"
                >
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--primary-soft)] text-sm font-bold text-[var(--primary-strong)]">
                        {String(employee?.name || 'U')
                          .split(' ')
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[#111827]">{employee.name || 'Unnamed Employee'}</h3>
                        <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-[#6b7280]">
                          {employee.employee_code || employee.code || 'No code'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right text-xs text-[#6b7280]">
                      <div>{employee.unit?.unit_name || 'Branch N/A'}</div>
                      <div className="mt-1 font-medium">{employee.department?.name || 'Department N/A'}</div>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-[1.25fr_0.95fr]">
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Status</p>
                      <div className="modal-status-group">
                        {STATUS_OPTIONS.map((status) => {
                          const isActive = entry.status === status.value;

                          return (
                            <button
                              key={status.value}
                              type="button"
                              onClick={() => handleStatusChange(employee.id, status.value)}
                              className={`min-w-[48px] rounded-[10px] border px-3 py-3 text-sm font-semibold transition duration-200 ${
                                isActive
                                  ? `${status.tone} scale-[1.02] shadow-[0_4px_12px_rgba(0,0,0,0.05)]`
                                  : 'border-[#e5e7eb] bg-[#f9fafb] text-[#6b7280] hover:bg-[#f1f5f9] hover:text-[#111827]'
                              }`}
                            >
                              {status.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Time</p>
                      <p className="mb-3 text-[11px] font-medium text-[#9ca3af]">
                        Auto-filled from shift or biometric sync
                      </p>
                      <div className="modal-time-group">
                        <div className="input-field flex flex-col justify-center">
                          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6b7280]">
                            In Time
                          </span>
                          <input
                            type="time"
                            value={entry.inTime}
                            disabled={isAbsent}
                            onChange={(e) => handleEntryChange(employee.id, { inTime: e.target.value })}
                            className="w-full bg-transparent outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>

                        <div className="input-field flex flex-col justify-center">
                          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6b7280]">
                            Out Time
                          </span>
                          <input
                            type="time"
                            value={entry.outTime}
                            disabled={isAbsent}
                            onChange={(e) => handleEntryChange(employee.id, { outTime: e.target.value })}
                            className="w-full bg-transparent outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Reason Code and Comments */}
                  <div className="mt-4 grid gap-4 lg:grid-cols-[1.25fr_0.95fr]">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Reason for manual update</label>
                      <select
                        value={entry.reason_code || ''}
                        onChange={(e) => handleEntryChange(employee.id, { reason_code: e.target.value })}
                        className="w-full rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-2.5 text-sm outline-none transition focus:border-violet-500 focus:bg-white"
                      >
                        <option value="">Select Reason</option>
                        {REASON_CODES.map(rc => <option key={rc.value} value={rc.value}>{rc.label}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Remarks / Comment</label>
                      <input
                        type="text"
                        placeholder="Why this manual change?"
                        value={entry.comment || ''}
                        onChange={(e) => handleEntryChange(employee.id, { comment: e.target.value })}
                        className="w-full rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-2.5 text-sm outline-none transition focus:border-violet-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  {entry.status === 'OT' && (
                    <div className="mt-4 animate-in slide-in-from-right-2 duration-300">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-violet-500">Overtime Hours</label>
                      <div className="flex items-center gap-2 max-w-[200px]">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          placeholder="e.g. 2.0"
                          value={entry.otHours || ''}
                          onChange={(e) => handleEntryChange(employee.id, { otHours: e.target.value })}
                          className="w-full rounded-xl border border-violet-100 bg-violet-50/30 px-4 py-2.5 text-sm font-bold text-violet-700 outline-none transition focus:border-violet-500 focus:bg-white"
                        />
                        <span className="text-[10px] font-bold text-violet-400">HRS</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="modal-footer border-t border-[#e5e7eb] bg-[#ffffff] px-0 pb-0 pt-5 sm:px-6 sm:pb-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="h-11 flex-1 rounded-[10px] bg-[#f3f4f6] px-[16px] py-[10px] text-[14px] font-medium text-[#374151] transition hover:bg-[#e5e7eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || displayEmployees.length === 0}
            className="btn-primary h-11 flex-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : null}
            Submit Attendance
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
};

export default MarkAttendanceModal;
