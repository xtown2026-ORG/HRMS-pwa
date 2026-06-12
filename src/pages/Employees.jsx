import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Users, Shield, Power, Search, Loader2, Pencil, KeyRound, X, Building2, Briefcase, Fingerprint, Clock, Trash2, RefreshCw } from "lucide-react";
import { getStoredUser } from "../utils/storage";
import { employeesApi, masterApi, usersApi } from "../services/attendance.api";
import AddEmployeeModal from "../components/AddEmployeeModal";
import SearchFilterRow from "../components/SearchFilterRow";
import EmptyState from "../components/EmptyState";
import ConfirmationModal from "../components/ConfirmationModal";
import { toast } from "react-hot-toast";

const Employees = () => {
  const user = getStoredUser();
  const role = String(user?.role || "").toUpperCase();
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [masterData, setMasterData] = useState({ units: [], departments: [], designations: [], shiftTypes: [] });

  const [machineEmployees, setMachineEmployees] = useState([]);
  const [officialEmployees, setOfficialEmployees] = useState([]);
  const [deletedEmployees, setDeletedEmployees] = useState([]);
  const [loading, setLoading] = useState({ machine: true, official: true, deleted: true });
  const [activeTab, setActiveTab] = useState("official");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [machinePage, setMachinePage] = useState(1);
  const [officialPage, setOfficialPage] = useState(1);
  const [deletedPage, setDeletedPage] = useState(1);
  const [machineFilter, setMachineFilter] = useState("ALL");
  const [officialFilter, setOfficialFilter] = useState("ALL");

  const [openModal, setOpenModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetEmployee, setResetEmployee] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null });
  const [resignModal, setResignModal] = useState({ isOpen: false, employee: null });
  const [resignationData, setResignationData] = useState({ resignation_date: new Date().toISOString().split('T')[0], reason: '', remarks: '' });
  const [isResigning, setIsResigning] = useState(false);


  const getEmployeeImageSrc = (value) => {
    if (!value) return "";
    if (typeof value !== "string") return "";
    if (value.startsWith("http")) return value;
    return value.startsWith("/") ? value : `/${value}`;
  };

  const normalizeText = (value) => {
    if (value === null || value === undefined) return "";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (typeof value === "object") {
      if ("name" in value && typeof value.name === "string") return value.name;
      if ("full_name" in value && typeof value.full_name === "string") return value.full_name;
      if ("label" in value && typeof value.label === "string") return value.label;
      return Object.values(value)
        .filter((item) => typeof item === "string" || typeof item === "number")
        .join(" ");
    }
    return "";
  };


const EmployeeCard = ({ id, name, role, department, status, employeeCode, imageSrc, onEdit, onReset, onDelete, onRestore, onStatusToggle, isDeleted }) => {
  const initials = name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "EE";
  const isActive = status === 'ACTIVE';

  return (
    <div className="employee-card w-[220px] bg-white rounded-xl p-4 border border-gray-100 shadow-[0_6px_16px_rgba(0,0,0,0.05)] space-y-3">

      {/* HEADER */}
      <div className="flex justify-between items-center text-[10px] text-gray-400 font-medium">
        <span>{employeeCode || "STAFF-XXX"}</span>
        <span className={`px-2 py-0.5 rounded-full ${isDeleted ? 'bg-red-100 text-red-700' : (isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600')}`}>
          {isDeleted ? "DELETED" : (status || "INACTIVE")}
        </span>
      </div>

      {/* PROFILE ROW */}
      <div className="flex items-center gap-3">
        <div 
          className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-xs font-semibold shadow-inner overflow-hidden ${isDeleted ? 'bg-red-400' : ''}`}
          style={!isDeleted ? { background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' } : {}}
        >
          {imageSrc && !isDeleted ? (
            <img src={imageSrc} className="w-full h-full object-cover rounded-full" />
          ) : (
            initials
          )}
        </div>

          <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-gray-800 line-clamp-1" title={name}>
            {name}
          </h3>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-500' : (status === 'RESIGNED' ? 'bg-amber-500' : 'bg-slate-300')}`}></span>
            <p className="text-[10px] text-gray-400 tracking-wide uppercase font-bold">
              {status === 'ACTIVE' ? 'Active Staff' : (status === 'RESIGNED' ? 'Resigned' : 'Inactive')}
            </p>
          </div>
        </div>
      </div>

      {/* DETAILS */}
      <div className="space-y-1.5 text-[12px] text-gray-600">
        <div className="flex items-center gap-2 min-w-0">
          <Briefcase className="w-3.5 h-3.5 text-gray-300 shrink-0" />
          <span className="truncate" title={role}>{role || "Staff"}</span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <Building2 className="w-3.5 h-3.5 text-gray-300 shrink-0" />
          <span className="truncate" title={department}>{department || "Operations"}</span>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex flex-col gap-2 pt-1">
        {isDeleted ? (
          <button
            onClick={onRestore}
            className="w-full py-2 rounded-lg text-white text-[13px] bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-sm flex justify-center items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Restore
          </button>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {status === 'ACTIVE' ? (
                <button
                  onClick={() => onStatusToggle('INACTIVE')}
                  className="py-1.5 rounded-lg text-[11px] font-bold border border-amber-100 bg-amber-50 text-amber-600 hover:bg-amber-100 transition-all"
                >
                  Resign
                </button>
              ) : status === 'INACTIVE' ? (
                <button
                  onClick={() => onStatusToggle('ACTIVE')}
                  className="py-1.5 rounded-lg text-[11px] font-bold border border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
                >
                  Set Active
                </button>
              ) : (
                <button
                  disabled
                  className="py-1.5 rounded-lg text-[11px] font-bold border border-slate-100 bg-slate-50 text-slate-400"
                >
                  Resigned
                </button>
              )}
              
              <button
                onClick={onEdit}
                className="py-1.5 rounded-lg text-white text-[11px] font-bold shadow-sm btn-primary btn-primary-solid"
              >
                Edit Profile
              </button>
            </div>

            {status === 'INACTIVE' && (
              <button
                onClick={() => onStatusToggle('INACTIVE')}
                className="w-full py-1.5 rounded-lg text-[11px] font-bold border border-amber-100 bg-amber-50 text-amber-600 hover:bg-amber-100 transition-all"
              >
                Mark as Resigned
              </button>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-slate-50 pt-2">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Controls</span>
              <div className="flex gap-1">
                <button
                  onClick={onReset}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-slate-600 transition-colors"
                  title="Reset Password"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onDelete}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 transition-colors"
                  title="Delete Employee"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

    </div>
  );
};

const MachineCard = ({ name, employeeCode, synced, onConvert, onDelete }) => {
  const initials = name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "BI";

  return (
    <div className="employee-card w-[220px] bg-white rounded-xl p-4 border border-gray-100 shadow-md space-y-4 flex flex-col justify-between h-full min-h-[180px]">
      <div>
        <div className="flex justify-between items-center text-[10px] text-gray-400 font-medium mb-2">
          <span>ID: {employeeCode}</span>
          <span className={`px-2 py-0.5 rounded-full ${synced ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {synced ? 'SYNCED' : 'PENDING'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold border border-slate-200 shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[13px] font-bold text-gray-800 truncate">{name}</h3>
              <p className="text-[10px] font-bold uppercase tracking-tighter truncate" style={{ color: 'rgb(var(--color-primary))' }}>Biometric User</p>
            </div>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-red-50 hover:bg-red-100 text-red-500 transition-colors shrink-0"
            title="Delete Machine User"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onConvert();
        }}
        disabled={synced}
        className="w-full mt-2 py-2.5 rounded-lg text-white text-[12px] font-bold shadow-lg disabled:opacity-50 transition-all active:scale-95 btn-primary btn-primary-solid"
      >
        {synced ? 'Synced' : 'CONVERT NOW'}
      </button>
    </div>
  );
};

const getMachineCode = (entry) =>
    String(
      entry?.emp_code ??
        entry?.user_code ??
        entry?.employee_code ??
        entry?.code ??
        entry?.user_id ??
        ""
    ).trim();

  const fetchLists = useCallback(async () => {
    setLoading({ machine: true, official: true, deleted: true });

    // 1. Fast Fetch: Official Employees and Master Data
    const fastFetch = async () => {
      try {
        const [officialRes, masterRes] = await Promise.allSettled([
          employeesApi.list({ limit: 100 }), 
          masterApi.getMasterData()
        ]);

        if (officialRes.status === 'fulfilled' && officialRes.value?.data?.success) {
          const employees = officialRes.value.data.data || [];
          const officialList = Array.isArray(employees) ? employees : (employees.official || []);
          setOfficialEmployees(officialList);
          
          // Quick stats update from first page
          const total = officialList.length;
          const active = officialList.filter((e) => String(e.status || '').toUpperCase() === 'ACTIVE').length;
          setStats({ total, active, inactive: total - active });
        }

        if (masterRes.status === 'fulfilled' && masterRes.value?.data?.success) {
          setMasterData(masterRes.value.data.data || { units: [], departments: [], designations: [], shiftTypes: [] });
        }
      } catch (err) {
        console.error("Fast fetch failed", err);
      } finally {
        setLoading(prev => ({ ...prev, official: false }));
        // Also trigger stats refresh from proper endpoint
        fetchStats();
      }
    };

    // 2. Background Fetch: Biometric Data and Deleted Items
    const backgroundFetch = async () => {
      try {
        const [machineRes, deletedRes] = await Promise.allSettled([
          employeesApi.listDeviceRaw(),
          employeesApi.list({ limit: 50, deleted: true })
        ]);

        if (machineRes.status === 'fulfilled' && machineRes.value?.data?.success) {
          setMachineEmployees(machineRes.value.data.data || []);
        }
        if (deletedRes.status === 'fulfilled' && deletedRes.value?.data?.success) {
          const employees = deletedRes.value.data.data || [];
          setDeletedEmployees(Array.isArray(employees) ? employees : (employees.official || []));
        }
      } catch (err) {
        console.error("Background fetch failed", err);
      } finally {
        setLoading(prev => ({ ...prev, machine: false, deleted: false }));
      }
    };

    fastFetch();
    backgroundFetch();
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await employeesApi.stats();
      if (res?.data?.success) setStats(res.data.data);
    } catch (err) {
      console.error("Failed to fetch employee stats", err);
    }
  }, []);

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  useEffect(() => {
    const handleIntegrationChange = () => {
      setMachineEmployees([]);
      setOfficialEmployees([]);
      fetchLists();
    };

    window.addEventListener("integrationchange", handleIntegrationChange);
    return () => window.removeEventListener("integrationchange", handleIntegrationChange);
  }, [fetchLists, fetchStats]);

  const handleEdit = (employee) => {
    setSelectedEmployee(employee);
    setOpenModal(true);
  };

  const handleSaveSuccess = () => {
    fetchLists();
    setOpenModal(false);
    setSelectedEmployee(null);
  };

  const closeResetModal = () => {
    setIsResetModalOpen(false);
    setResetEmployee(null);
    setNewPassword("");
  };

  const openResetModal = (employee) => {
    setResetEmployee(employee);
    setNewPassword("");
    setIsResetModalOpen(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const userId = resetEmployee?.user_id || resetEmployee?.accountInfo?.id;

    if (!userId) {
      toast.error("Login account not found for this employee.");
      return;
    }

    if (!newPassword.trim()) {
      toast.error("Please enter a new password.");
      return;
    }

    setIsResetting(true);
    try {
      await usersApi.resetPassword(userId, { new_password: newPassword.trim() });
      toast.success("Password reset successfully");
      closeResetModal();
        fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    } finally {
      setIsResetting(false);
    }
  };

  const handleConvert = async (entry) => {
    const machineCode = getMachineCode(entry);
    if (!machineCode) {
      toast.error("Biometric user code missing for this record.");
      return;
    }

    if (entry.synced) {
      toast.success("This biometric user is already converted.");
      return;
    }

    try {
      // Request next available official employee code from server
      let nextCode = null;
      try {
        const nextRes = await employeesApi.getNextCode();
        // try common response shapes
        nextCode = nextRes?.data?.data?.next_code || nextRes?.data?.data?.code || nextRes?.data?.data || nextRes?.data?.next_code || null;
      } catch (e) {
        console.warn('Failed to fetch next employee code, falling back to machine code', e);
      }

      
      await employeesApi.convertMachineEmployee({
  biometric_id: machineCode
});
      toast.success(`Converted ${machineCode} as official employee.`);
      await fetchLists();
      console.log("Employee converted successfully and reloaded");
    } catch (error) {
      console.error("Conversion failed", error);
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };

  const handleDelete = (employee) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Employee",
      message: `Are you sure you want to delete ${employee.name}?`,
      onConfirm: async () => {
        try {
          await employeesApi.remove(employee.id);
          toast.success(`${employee.name} moved to Recently Deleted`);
          fetchLists();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete employee");
        }
      }
    });
  };

  const handleRestore = async (employee) => {
    try {
      await employeesApi.restore(employee.id);
      toast.success(`${employee.name} restored successfully`);
      fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to restore employee");
    }
  };

  const handleStatusToggle = async (employee, newStatus) => {
    if (newStatus === 'INACTIVE') {
      setResignModal({ isOpen: true, employee });
      return;
    }
    try {
      await employeesApi.updateStatus(employee.id, { status: newStatus });
      toast.success(`${employee.name} is now ${newStatus.toLowerCase()}`);
      fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleResignSubmit = async (e) => {
    e.preventDefault();
    if (!resignationData.resignation_date) {
      toast.error("Please select a resignation date");
      return;
    }

    setIsResigning(true);
    try {
      await employeesApi.resign(resignModal.employee.id, resignationData);
      toast.success(`${resignModal.employee.name} has resigned`);
      setResignModal({ isOpen: false, employee: null });
      setResignationData({ resignation_date: new Date().toISOString().split('T')[0], reason: '', remarks: '' });
      fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to process resignation");
    } finally {
      setIsResigning(false);
    }
  };

  const handleMachineDelete = (machineCode) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Machine User",
      message: `Are you sure you want to delete biometric user ${machineCode}?`,
      onConfirm: async () => {
        try {
          await employeesApi.removeMachine(machineCode);
          toast.success(`Machine user ${machineCode} moved to Recently Deleted`);
          fetchLists();
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete machine user");
        }
      }
    });
  };

  const employeeStatusStyles = {
    ACTIVE: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    INACTIVE: "bg-slate-100 text-slate-600 border border-slate-200",
  };

  const filteredMachineEmployees = useMemo(() => {
    return machineEmployees
      .filter((emp) => {
        const searchTerm = search.trim().toLowerCase();
        if (!searchTerm) return true;
        return (
          normalizeText(getMachineCode(emp)).toLowerCase().includes(searchTerm) ||
          normalizeText(emp.name).toLowerCase().includes(searchTerm)
        );
      })
      .filter((emp) => {
        if (machineFilter === "SYNCED") return emp.synced;
        if (machineFilter === "NOT_SYNCED") return !emp.synced;
        return true;
      })
      .sort((a, b) => getMachineCode(a).localeCompare(getMachineCode(b), undefined, { numeric: true, sensitivity: "base" }));
  }, [machineEmployees, search, machineFilter]);

  const filteredOfficialEmployees = useMemo(() => {
    return officialEmployees
      .filter((emp) => {
        const searchTerm = search.trim().toLowerCase();
        if (!searchTerm) return true;
        return (
          normalizeText(emp.name).toLowerCase().includes(searchTerm) ||
          normalizeText(emp.employee_code).toLowerCase().includes(searchTerm) ||
          normalizeText(emp.user_code).toLowerCase().includes(searchTerm)
        );
      })
      .filter((emp) => {
        if (officialFilter === "ACTIVE") return emp.status === "ACTIVE";
        if (officialFilter === "INACTIVE") return emp.status === "INACTIVE";
        return true;
      });
  }, [officialEmployees, search, officialFilter]);

  const machineTotalPages = Math.max(1, Math.ceil(filteredMachineEmployees.length / pageSize));
  const officialTotalPages = Math.max(1, Math.ceil(filteredOfficialEmployees.length / pageSize));

  const paginatedMachineEmployees = filteredMachineEmployees.slice((machinePage - 1) * pageSize, machinePage * pageSize);
  const paginatedOfficialEmployees = filteredOfficialEmployees.slice((officialPage - 1) * pageSize, officialPage * pageSize);

  useEffect(() => {
    setMachinePage(1);
    setOfficialPage(1);
  }, [search, pageSize]);

  return (
    <div className="layout-wrapper page-stack pb-24 overflow-hidden hrms-clean-bg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
        <h2 className="title-text flex items-center gap-3">
          <Users size={22} className="text-gray-600" /> Employee Management
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card p-4 sm:p-6 flex items-center gap-3">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'rgb(var(--color-primary-soft))', color: 'rgb(var(--color-primary))' }}
          >
            <Users size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Official Employees</p>
            <h4 className="text-xl sm:text-2xl font-bold text-gray-900 leading-none">{stats.total}</h4>
          </div>
        </div>

        <div className="card p-4 sm:p-6 flex items-center gap-3">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <Shield size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Active</p>
            <h4 className="text-xl sm:text-2xl font-bold text-gray-900 leading-none">{stats.active}</h4>
          </div>
        </div>

        <div className="card p-4 sm:p-6 flex items-center gap-3">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-xl flex items-center justify-center">
            <Power size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Inactive</p>
            <h4 className="text-xl sm:text-2xl font-bold text-gray-900 leading-none">{stats.inactive}</h4>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 overflow-x-auto">
          {[
            { id: "official", label: "Official Employees" },
            { id: "machine", label: "Machine Employees" },
            { id: "deleted", label: "Recently Deleted" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition ${activeTab === tab.id ? "bg-[var(--primary)] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full">
          <SearchFilterRow
            value={search}
            onChange={(v) => setSearch(v)}
            rowCount={pageSize}
            onRowCountChange={(v) => setPageSize(v)}
            rowOptions={[10, 20, 50]}
            extraControls={null}
          />
        </div>
      </div>

      {activeTab === "machine" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="section-title">Machine Employees</p>
              <h3 className="text-2xl font-semibold text-gray-900">Biometric user queue</h3>
            </div>
            <select
              value={machineFilter}
              onChange={(e) => setMachineFilter(e.target.value)}
              className="input h-10 w-full max-w-xs"
            >
              <option value="ALL">All machine users</option>
              <option value="SYNCED">Synced</option>
              <option value="NOT_SYNCED">Not Synced</option>
            </select>
          </div>

          {loading.machine ? (
            <div className="card p-6 flex items-center justify-center gap-3 text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-amber-500" /> Loading machine employees...
            </div>
          ) : filteredMachineEmployees.length === 0 ? (
            <EmptyState title="No biometric users" desc="No raw device employees are available. Check your biometric devices and sync status." icon={Users} />
          ) : (
            <>
              <div className="responsive-grid">
                {paginatedMachineEmployees.map((emp) => (
                  <div key={getMachineCode(emp)} className="employee-card-wrapper">
                    <MachineCard 
                      name={emp.name || `Biometric ${getMachineCode(emp)}`}
                      employeeCode={getMachineCode(emp)}
                      synced={emp.synced}
                      onConvert={() => handleConvert(emp)}
                      onDelete={() => handleMachineDelete(getMachineCode(emp))}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-gray-500">
                <span>Showing {paginatedMachineEmployees.length} of {filteredMachineEmployees.length} biometric users</span>
                <div className="flex items-center gap-2">
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setMachinePage((page) => Math.max(1, page - 1))}
                    disabled={machinePage === 1}
                  >
                    Prev
                  </button>
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setMachinePage((page) => Math.min(machineTotalPages, page + 1))}
                    disabled={machinePage >= machineTotalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : activeTab === "official" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="section-title">Official Employees</p>
              <h3 className="text-2xl font-semibold text-gray-900">Approved HRMS staff</h3>
            </div>
            <select
              value={officialFilter}
              onChange={(e) => setOfficialFilter(e.target.value)}
              className="input h-10 w-full max-w-xs"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="RESIGNED">Resigned</option>
            </select>
          </div>

          {loading.official ? (
            <div className="card p-6 flex items-center justify-center gap-3 text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-amber-500" /> Loading official employees...
            </div>
          ) : filteredOfficialEmployees.length === 0 ? (
            <EmptyState title="No official employees" desc="Add or convert biometric users to build your HRMS roster." icon={Users} />
          ) : (
            <>
              <div className="responsive-grid">
                {paginatedOfficialEmployees.map((emp) => (
                  <div key={emp.id} className="employee-card-wrapper">
                    <EmployeeCard 
                      id={emp.id}
                      name={[emp.name, emp.surname].filter(Boolean).join(" ") || emp.user_code || "Unnamed Employee"}
                      employeeCode={emp.employee_code || emp.user_code || "STAFF-XXX"}
                      status={emp.status}
                      role={normalizeText(emp.designation || emp.designationInfo?.name)}
                      department={normalizeText(emp.department?.name || emp.department_name)}
                      imageSrc={getEmployeeImageSrc(emp.profile_image || emp.profileImage)}
                      onEdit={() => handleEdit(emp)}
                      onReset={() => openResetModal(emp)}
                      onDelete={() => handleDelete(emp)}
                      onStatusToggle={(status) => handleStatusToggle(emp, status)}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-gray-500">
                <span>Showing {paginatedOfficialEmployees.length} of {filteredOfficialEmployees.length} official employees</span>
                <div className="flex items-center gap-2">
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setOfficialPage((page) => Math.max(1, page - 1))}
                    disabled={officialPage === 1}
                  >
                    Prev
                  </button>
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setOfficialPage((page) => Math.min(officialTotalPages, page + 1))}
                    disabled={officialPage >= officialTotalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="section-title">Recently Deleted</p>
              <h3 className="text-2xl font-semibold text-gray-900">Soft deleted employees</h3>
            </div>
          </div>

          {loading.deleted ? (
            <div className="card p-6 flex items-center justify-center gap-3 text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-amber-500" /> Loading deleted employees...
            </div>
          ) : deletedEmployees.length === 0 ? (
            <EmptyState title="No deleted employees" desc="Your trash is empty." icon={Trash2} />
          ) : (
            <>
              <div className="responsive-grid">
                {deletedEmployees.slice((deletedPage - 1) * pageSize, deletedPage * pageSize).map((emp) => (
                  <div key={emp.id} className="employee-card-wrapper">
                    <EmployeeCard 
                      name={[emp.name, emp.surname].filter(Boolean).join(" ") || emp.user_code || "Unnamed Employee"}
                      employeeCode={emp.employee_code || emp.user_code || "STAFF-XXX"}
                      status={emp.status}
                      role={normalizeText(emp.designation || emp.designationInfo?.name)}
                      department={normalizeText(emp.department?.name || emp.department_name)}
                      imageSrc={getEmployeeImageSrc(emp.profile_image || emp.profileImage)}
                      onRestore={() => handleRestore(emp)}
                      isDeleted={true}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-gray-500">
                <span>Showing {Math.min(deletedEmployees.length, pageSize)} of {deletedEmployees.length} deleted employees</span>
                <div className="flex items-center gap-2">
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setDeletedPage((page) => Math.max(1, page - 1))}
                    disabled={deletedPage === 1}
                  >
                    Prev
                  </button>
                  <button
                    className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    onClick={() => setDeletedPage((page) => Math.min(Math.ceil(deletedEmployees.length / pageSize), page + 1))}
                    disabled={deletedPage >= Math.ceil(deletedEmployees.length / pageSize)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <AddEmployeeModal
        isOpen={openModal}
        onClose={() => {
          setOpenModal(false);
          setSelectedEmployee(null);
        }}
        masterData={masterData}
        onSuccess={handleSaveSuccess}
        editMode={!!selectedEmployee}
        employeeData={selectedEmployee}
      />

      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm px-4">
          <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.22)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="section-title">Official Employees</p>
                <h3 className="text-[18px] font-bold text-slate-900">Reset Password</h3>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                className="icon-btn h-10 w-10 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-900"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 px-6 py-6">
              <div className="rounded-[20px] border border-slate-100 bg-slate-50/80 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Employee</p>
                <p className="mt-1 text-[15px] font-bold text-slate-900">
                  {resetEmployee?.name || resetEmployee?.employeeInfo?.name || "Unknown"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {resetEmployee?.employee_code || resetEmployee?.user_code || "No employee code"}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input"
                  placeholder="Enter new password"
                  autoFocus
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeResetModal} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="btn-primary btn-primary-solid flex-[1.3]"
                >
                  {isResetting ? <Loader2 className="animate-spin" size={18} /> : <KeyRound size={18} />}
                  Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resignModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm px-4">
          <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.22)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="section-title">Employee Resignation</p>
                <h3 className="text-[18px] font-bold text-slate-900">Process Resignation</h3>
              </div>
              <button
                type="button"
                onClick={() => setResignModal({ isOpen: false, employee: null })}
                className="icon-btn h-10 w-10 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-900"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleResignSubmit} className="space-y-4 px-6 py-6">
              <div className="rounded-[20px] border border-slate-100 bg-amber-50/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-600">Employee to Resign</p>
                <p className="mt-1 text-[15px] font-bold text-slate-900">
                  {resignModal.employee?.name || "Unknown"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {resignModal.employee?.employee_code || "No employee code"}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">
                  Resignation Date
                </label>
                <input
                  type="date"
                  value={resignationData.resignation_date}
                  onChange={(e) => setResignationData({ ...resignationData, resignation_date: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">
                  Reason (Optional)
                </label>
                <textarea
                  value={resignationData.reason}
                  onChange={(e) => setResignationData({ ...resignationData, reason: e.target.value })}
                  className="input min-h-[80px] py-2"
                  placeholder="Enter reason for resignation"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setResignModal({ isOpen: false, employee: null })} 
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResigning}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-4 rounded-xl flex-1 flex items-center justify-center gap-2 shadow-lg shadow-amber-200 transition-all active:scale-95"
                >
                  {isResigning ? <Loader2 className="animate-spin" size={18} /> : <Power size={18} />}
                  Confirm Resign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
};

export default Employees;
