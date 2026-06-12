import React, { useEffect, useState, useCallback } from "react";
import { employeesApi } from "../services/attendance.api";
import { Pencil } from "lucide-react";

// Active Employees page: list view, defensive rendering
const ActiveEmployeesPage = () => {
  const [employees, setEmployees] = useState([]); // always array
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await employeesApi.list({ is_active: true, limit: 1000, page: 1 });
      const payload = res?.data?.data ?? res?.data ?? [];
      const list = Array.isArray(payload?.rows)
        ? payload.rows
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
            ? payload
            : [];
      // Detect machine-style records and only include converted/official ones
      const sample = (Array.isArray(list) && list.find(Boolean)) || {};
      const looksLikeMachine = Boolean(sample && (sample.emp_code || sample.user_code || sample.code) && !sample.employee_code && !sample.id && sample.is_official !== true);
      const filteredList = looksLikeMachine
        ? list.filter((e) => e && (e.is_official === true || e.synced || e.employee_code || e.user_id || e.id))
        : list;
      const activeOnly = filteredList.filter((emp) => (emp?.status || "").toUpperCase() === "ACTIVE");
      setEmployees(activeOnly);
    } catch (err) {
      console.error("ACTIVE_EMPLOYEES_LOAD_ERROR", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load active employees");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => {
    const handler = () => fetchEmployees();
    window.addEventListener("refresh-active-employees", handler);
    return () => window.removeEventListener("refresh-active-employees", handler);
  }, [fetchEmployees]);

  const safeList = Array.isArray(employees) ? employees.filter(Boolean) : [];

  if (loading) return <div className="page"><h1 className="page-title">Active Employees</h1><p>Loading...</p></div>;
  if (error) return <div className="page"><h1 className="page-title">Active Employees</h1><p className="text-red-600">{error}</p></div>;

  return (
    <div className="page space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-gray-400">Employees</p>
          <h1 className="page-title">Active Employees</h1>
        </div>
      </div>

      {safeList.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
          No Active Employees
        </div>
      )}

      <div className="space-y-2">
        <div className="flex text-[11px] font-semibold uppercase tracking-wide text-gray-500 px-3">
          <div className="flex-1">Name</div>
          <div className="w-28 text-center">Status</div>
          <div className="w-24 text-right">Actions</div>
        </div>
        {safeList.map((emp, idx) => (
          <div key={emp?.id || emp?.employee_id || idx} className="flex items-center gap-3 px-3 py-2 rounded-lg border border-gray-100 hover:bg-gray-50 transition">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 truncate">{emp?.name || emp?.full_name || "—"}</p>
              <p className="text-xs text-gray-500 truncate">{emp?.employee_code || ""}</p>
            </div>
            <div className="w-28 flex justify-center">
              <span className="inline-flex rounded-full px-3 py-1 text-[11px] font-semibold bg-emerald-100 text-emerald-700">Active</span>
            </div>
            <div className="w-24 flex justify-end">
              <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-gray-50 hover:bg-amber-50 text-gray-700 hover:text-amber-700 transition-all text-sm">
                <Pencil size={14} />
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActiveEmployeesPage;
