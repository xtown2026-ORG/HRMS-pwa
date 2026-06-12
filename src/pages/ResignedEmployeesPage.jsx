import React, { useEffect, useState, useCallback } from "react";
import { Users, Search, Loader2, Calendar, FileText, UserCheck, Building2, Briefcase, Trash2 } from "lucide-react";
import { employeesApi } from "../services/attendance.api";
import EmptyState from "../components/EmptyState";
import SearchFilterRow from "../components/SearchFilterRow";
import { toast } from "react-hot-toast";

const ResignedEmployeesPage = () => {
  const [resignedEmployees, setResignedEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const fetchResigned = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeesApi.listResigned();
      if (res?.data?.success) {
        setResignedEmployees(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch resigned employees", err);
      const msg = err.response?.data?.message || err.message || "Failed to load resigned employees";
      const detail = err.response?.data?.error ? ` (${err.response.data.error})` : "";
      toast.error(`${msg}${detail}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResigned();
  }, [fetchResigned]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this resigned employee record?")) return;
    try {
      await employeesApi.remove(id);
      toast.success("Employee record deleted successfully");
      setResignedEmployees(prev => prev.filter(emp => emp.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete employee");
    }
  };

  const filteredEmployees = resignedEmployees.filter((emp) => {
    const searchTerm = search.toLowerCase();
    return (
      emp.name?.toLowerCase().includes(searchTerm) ||
      emp.employee_code?.toLowerCase().includes(searchTerm) ||
      emp.department?.name?.toLowerCase().includes(searchTerm)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const paginatedEmployees = filteredEmployees.slice((page - 1) * pageSize, page * pageSize);

  const ResignedEmployeeCard = ({ emp }) => {
    const resignation = emp.resignationInfo || {};
    const initials = emp.name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "RE";

    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all space-y-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-sm">
              {emp.profile_image ? (
                <img src={emp.profile_image} className="w-full h-full object-cover rounded-full" alt="" />
              ) : initials}
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{emp.name} {emp.surname}</h3>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{emp.employee_code}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-bold uppercase tracking-wider border border-amber-100">
              Resigned
            </span>
            <button 
              onClick={() => handleDelete(emp.id)} 
              className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors shadow-sm border border-transparent hover:border-rose-100" 
              title="Delete Record"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5 text-slate-300" />
            <span className="truncate">{emp.designationInfo?.name || "Staff"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-slate-300" />
            <span className="truncate">{emp.department?.name || "Operations"}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-50 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Resigned Date</span>
            </div>
            <span className="font-bold text-slate-700">{resignation.resignation_date || "N/A"}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-slate-400">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Approved By</span>
            </div>
            <span className="font-bold text-slate-700">{resignation.approver?.username || "Admin"}</span>
          </div>
        </div>

        {resignation.reason && (
          <div className="bg-slate-50 rounded-xl p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tight">
              <FileText className="w-3 h-3" />
              Reason for Resignation
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed italic">
              "{resignation.reason}"
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="layout-wrapper page-stack pb-24 hrms-clean-bg min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6">
        <div>
          <h2 className="title-text flex items-center gap-3">
            <Users size={22} className="text-slate-600" /> Resigned Employees
          </h2>
          <p className="text-sm text-slate-400 mt-1">Directory of staff who have left the organization</p>
        </div>
      </div>

      <div className="card p-4 sm:p-6 mb-6 flex items-center gap-4 bg-gradient-to-br from-white to-slate-50 border-white shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shadow-inner">
          <Users size={28} />
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Total Resigned Staff</p>
          <h4 className="text-3xl font-black text-slate-900 leading-none mt-1">{resignedEmployees.length}</h4>
        </div>
      </div>

      <div className="mb-6">
        <SearchFilterRow
          value={search}
          onChange={(v) => setSearch(v)}
          rowCount={pageSize}
          onRowCountChange={(v) => {
            setPageSize(v);
            setPage(1);
          }}
          rowOptions={[10, 20, 50]}
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
          <p className="font-medium animate-pulse">Loading resigned archive...</p>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <EmptyState 
          title={search ? "No matches found" : "Archive is empty"} 
          desc={search ? "Try adjusting your search terms." : "No resignation records found in the system."} 
          icon={Users} 
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedEmployees.map((emp) => (
              <ResignedEmployeeCard key={emp.id} emp={emp} />
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 font-medium">
            <p>Showing {paginatedEmployees.length} of {filteredEmployees.length} records</p>
            <div className="flex items-center gap-1">
              <button
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-30 transition-colors shadow-sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <div className="px-4 text-slate-900 font-bold">
                Page {page} of {totalPages}
              </div>
              <button
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-30 transition-colors shadow-sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ResignedEmployeesPage;
