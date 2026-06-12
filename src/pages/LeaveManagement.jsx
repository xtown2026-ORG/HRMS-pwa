import React, { useEffect, useMemo, useState } from "react";
import { CalendarRange, Loader2, Check, X, Plus } from "lucide-react";
import { leaveApi } from "../services/attendance.api";
import { toast } from "react-hot-toast";
import { getStoredUser, persistStoredAuth } from "../utils/storage";
import ConfirmationModal from "../components/ConfirmationModal";
import api from "../services/api";

const statusClass = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

const LeaveManagement = () => {
  const [user, setUser] = useState(getStoredUser());
  const role = String(user?.role || "").toUpperCase();
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

  const [form, setForm] = useState({
    leave_type: "Casual",
    from_date: "",
    to_date: "",
    reason: "",
  });
  const [myLeaves, setMyLeaves] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loadingMy, setLoadingMy] = useState(false);
  const [loadingReq, setLoadingReq] = useState(false);
  const [filter, setFilter] = useState("pending");
  const [submitting, setSubmitting] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null, action: '' });

  // Sync profile to ensure correct role/details
  useEffect(() => {
    const syncProfile = async () => {
      try {
        const res = await api.get('/auth/profile');
        if (res.data?.success) {
          const freshUser = res.data.data;
          setUser(freshUser);
          persistStoredAuth({ user: freshUser });
        }
      } catch (err) {
        console.warn("LeaveManagement profile sync failed");
      }
    };
    syncProfile();
  }, []);

  const loadMy = async () => {
    setLoadingMy(true);
    try {
      const res = await leaveApi.my();
      setMyLeaves(res.data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load my leaves");
    } finally {
      setLoadingMy(false);
    }
  };

  const loadRequests = async () => {
    if (!isAdmin) return;
    setLoadingReq(true);
    try {
      const res = await leaveApi.list(filter === "all" ? {} : { status: filter });
      setRequests(res.data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load requests");
    } finally {
      setLoadingReq(false);
    }
  };

  useEffect(() => {
    loadMy();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [filter, isAdmin]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leaveApi.apply(form);
      toast.success("Leave applied");
      setForm({ leave_type: "Casual", from_date: "", to_date: "", reason: "" });
      loadMy();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to apply");
    } finally {
      setSubmitting(false);
    }
  };

  const act = (id, action) => {
    setConfirmModal({ isOpen: true, id, action });
  };

  const confirmAct = async () => {
    const { id, action } = confirmModal;
    try {
      action === "approve" ? await leaveApi.approve(id) : await leaveApi.reject(id);
      toast.success(`Leave ${action}d`);
      loadRequests();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Failed to ${action}`);
    } finally {
      setConfirmModal({ isOpen: false, id: null, action: '' });
    }
  };

  const renderRow = (row, showActions) => (
    <div key={row.id} className="flex items-center gap-3 rounded-lg border border-gray-100 px-3 py-2 hover:bg-gray-50">
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">
          {row.employee?.name || "Me"} · {row.leave_type}
        </p>
        <p className="text-xs text-gray-500 truncate">
          {row.from_date} → {row.to_date} · {row.reason || "No reason"}
        </p>
      </div>
      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${statusClass[row.status]}`}>{row.status}</span>
      {showActions && row.status === "pending" && (
        <div className="flex gap-2">
          <button
            onClick={() => act(row.id, "approve")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs"
          >
            <Check size={14} /> Approve
          </button>
          <button
            onClick={() => act(row.id, "reject")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs"
          >
            <X size={14} /> Reject
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 pb-24 max-w-[1200px] mx-auto px-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="section-title">Leave Management</p>
          <h2 className="title-text flex items-center gap-2 text-[26px]">
            <CalendarRange className="text-[#f59e0b]" /> Leaves
          </h2>
        </div>
      </div>

      {isAdmin && (
        <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Leave Requests</h3>
              <p className="text-xs text-gray-400 font-medium">Review and authorize personnel absence requests</p>
            </div>
            <div className="flex items-center gap-3">
              <select 
                value={filter} 
                onChange={(e) => setFilter(e.target.value)} 
                className="input min-w-[140px] !h-11 shadow-sm"
              >
                <option value="pending">Pending Only</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">View All</option>
              </select>
              {loadingReq && <Loader2 className="w-5 h-5 animate-spin text-[rgb(var(--color-primary))]" />}
            </div>
          </div>

          {requests.length === 0 && !loadingReq ? (
            <p className="text-sm text-gray-500">No requests.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {requests.map((r) => renderRow(r, true))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Apply Leave</h3>
              <p className="text-xs text-gray-400 font-medium">Request professional time off</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 shadow-sm">
              <Plus size={20} />
            </div>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">Leave Type*</label>
              <select
                className="input shadow-sm"
                value={form.leave_type}
                onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
              >
                {["Casual", "Sick", "Paid", "Unpaid", "Other"].map((t) => (
                  <option key={t}>{t} Leave</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">Effective From*</label>
                <input
                  type="date"
                  className="input shadow-sm"
                  value={form.from_date}
                  onChange={(e) => setForm({ ...form, from_date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">Effective To*</label>
                <input
                  type="date"
                  className="input shadow-sm"
                  value={form.to_date}
                  onChange={(e) => setForm({ ...form, to_date: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">Reason for Absence</label>
              <textarea
                className="input shadow-sm min-h-[100px]"
                placeholder="Explain the reason for your leave request..."
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary w-full shadow-lg !h-12 mt-2" disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" size={18} /> : "Submit Application"}
            </button>
          </form>
        </div>

        <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-gray-800">My Leave History</h3>
              <p className="text-xs text-gray-400 font-medium">Track your personal absence records</p>
            </div>
            {loadingMy && <Loader2 className="w-5 h-5 animate-spin text-[rgb(var(--color-primary))]" />}
          </div>
          {myLeaves.length === 0 && !loadingMy ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-300">
              <CalendarRange size={48} className="opacity-10 mb-2" />
              <p className="text-sm font-semibold italic">No leave applications found</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-2 custom-scrollbar">
              {myLeaves.map((r) => renderRow(r, false))}
            </div>
          )}
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.action === 'approve' ? 'Approve Leave' : 'Reject Leave'}
        message={`Are you sure you want to ${confirmModal.action} this leave?`}
        onConfirm={confirmAct}
        onCancel={() => setConfirmModal({ isOpen: false, id: null, action: '' })}
        confirmText={confirmModal.action === 'approve' ? 'Approve' : 'Reject'}
        type={confirmModal.action === 'approve' ? 'success' : 'danger'}
      />
    </div>
  );
};

export default LeaveManagement;
