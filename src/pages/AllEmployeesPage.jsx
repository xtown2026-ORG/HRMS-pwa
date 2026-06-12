import React, { useEffect, useState } from "react";
import api from '../services/api';
import { Pencil, Eye, Users } from "lucide-react";
import AddEmployeeModal from "../components/AddEmployeeModal";
import { masterApi } from "../services/attendance.api";

const statusBadge = (status = "") => {
  const key = status.toString().toUpperCase();
  if (key === "ACTIVE") return "bg-green-100 text-green-700";
  if (key === "INACTIVE") return "bg-gray-100 text-gray-600";
  if (key === "PROBATION") return "bg-amber-100 text-amber-700";
  if (key === "RESIGNED") return "bg-red-100 text-red-700";
  return "bg-gray-100 text-gray-600";
};

const AllEmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const limit = 10;
  const [total, setTotal] = useState(0);
  const [openModal, setOpenModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [masterData, setMasterData] = useState({ units: [], departments: [], designations: [], shiftTypes: [] });

  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/employees", { params: { limit, page: page + 1 } });
      const payload = res.data?.data ?? res.data;
      const rows =
        Array.isArray(payload?.rows)
          ? payload.rows
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload)
              ? payload
              : [];
      setEmployees(rows);
      const totalVal = payload?.count ?? payload?.total ?? payload?.meta?.total ?? rows.length;
      setTotal(Number.isFinite(totalVal) ? totalVal : rows.length);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
      setEmployees([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEmployees(); }, [page]);
  const handleEdit = (emp) => {
    setEditingEmp(emp);
    setOpenModal(true);
  };

  const handleSuccess = () => {
    setOpenModal(false);
    setEditingEmp(null);
    fetchEmployees();
    // notify ActiveEmployeesPage to refresh
    window.dispatchEvent(new Event("refresh-active-employees"));
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await masterApi.getMasterData();
        const data = res.data?.data || {};
        setMasterData({
          units: data.units || [],
          departments: data.departments || [],
          designations: data.designations || [],
          shiftTypes: data.shiftTypes || [],
        });
      } catch {
        setMasterData({ units: [], departments: [], designations: [], shiftTypes: [] });
      }
    })();
  }, []);

  const totalPages = Math.max(1, Math.ceil((total || employees.length || 1) / limit));

  return (
    <div className="page space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-gray-400">Employees</p>
          <h1 className="page-title">All Employees</h1>
        </div>
        <div className="text-sm text-gray-500 flex items-center gap-2">
          <span>Page {page + 1} / {totalPages}</span>
          <button className="btn-secondary" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</button>
          <button className="btn-secondary" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next</button>
        </div>
      </div>

      {loading ? (
        <div className="card p-6 flex items-center gap-3 text-gray-500">
          <Users size={18} /> Loading employees...
        </div>
      ) : error ? (
        <div className="card p-6 text-red-600">{error}</div>
      ) : employees.length === 0 ? (
        <div className="card p-6 text-gray-500">No employees found.</div>
      ) : (
        <div className="space-y-2">
          <div className="flex text-xs font-semibold uppercase text-gray-500 px-3">
            <div className="flex-1">Name</div>
            <div className="w-32 text-center">Status</div>
            <div className="w-32 text-right">Actions</div>
          </div>
          {employees.map((emp, idx) => (
            <div key={emp.id || emp.employee_id || idx} className="flex items-center gap-3 px-3 py-2 rounded-lg border border-gray-100 hover:bg-gray-50">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{emp.name || emp.full_name || emp.employee_name || "—"}</p>
                <p className="text-xs text-gray-500 truncate">{emp.employee_code || emp.user_code || ""}</p>
              </div>
              <div className="w-32 flex justify-center">
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusBadge(emp.status)}`}>{emp.status || "Unknown"}</span>
              </div>
              <div className="w-32 flex justify-end gap-2 text-sm">
                <button className="btn-tertiary flex items-center gap-1"><Eye size={14} /> View</button>
                <button className="btn-secondary flex items-center gap-1" onClick={() => handleEdit(emp)}><Pencil size={14} /> Edit</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddEmployeeModal
        isOpen={openModal}
        onClose={() => { setOpenModal(false); setEditingEmp(null); }}
        masterData={masterData}
        onSuccess={handleSuccess}
        editMode={true}
        employeeData={editingEmp}
      />
    </div>
  );
};

export default AllEmployeesPage;
