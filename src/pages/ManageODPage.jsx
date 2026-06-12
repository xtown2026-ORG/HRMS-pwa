import React, { useState, useEffect } from 'react';
import { odApi } from '../services/od.api';
import toast from 'react-hot-toast';
import { Check, X, ClipboardList, User, Calendar, MessageSquare } from 'lucide-react';

const ManageODPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchRequests = async () => {
    try {
      const res = await odApi.list({ status: 'PENDING' });
      if (res.data?.success) setRequests(res.data.data);
    } catch (err) {
      toast.error("Failed to fetch OD requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (id, status) => {
    const comment = window.prompt(`Enter comment for ${status.toLowerCase()}:`, "");
    setProcessingId(id);
    try {
      const res = await odApi.approve(id, { status, comment });
      if (res.data?.success) {
        toast.success(`Request ${status.toLowerCase()} successfully`);
        fetchRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 rounded-2xl shadow-lg" style={{ backgroundColor: 'rgb(var(--color-primary))' }}>
          <ClipboardList className="text-white" size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-800">OD Approvals</h1>
          <p className="text-slate-500 font-medium">Manage employee On-Duty applications</p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-100 rounded-3xl animate-pulse" />)}
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
          <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="text-slate-300" size={40} />
          </div>
          <h3 className="text-xl font-bold text-slate-700">All caught up!</h3>
          <p className="text-slate-500">No pending OD requests at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {requests.map((req) => (
            <div key={req.id} className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden flex flex-col group hover:-translate-y-1 transition-all duration-300">
              <div className="p-6 space-y-4 flex-1">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl flex items-center justify-center font-bold text-xl" style={{ backgroundColor: 'rgba(var(--color-primary), 0.1)', color: 'rgb(var(--color-primary))' }}>
                    {req.employee?.name?.[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{req.employee?.name}</h3>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{req.employee?.employee_code}</p>
                  </div>
                </div>

                <div className="space-y-2 bg-slate-50 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold">
                    <Calendar size={16} style={{ color: 'rgb(var(--color-primary))' }} />
                    {req.from_date} to {req.to_date}
                  </div>
                  <div className="flex items-start gap-2 text-slate-600 text-sm italic">
                    <MessageSquare size={16} className="text-slate-400 mt-1 shrink-0" />
                    {req.reason}
                  </div>
                </div>
              </div>

              <div className="p-2 bg-slate-50 flex gap-2">
                <button
                  disabled={processingId === req.id}
                  onClick={() => handleAction(req.id, 'APPROVED')}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Check size={20} /> Approve
                </button>
                <button
                  disabled={processingId === req.id}
                  onClick={() => handleAction(req.id, 'REJECTED')}
                  className="flex-1 bg-rose-500 hover:bg-rose-600 text-white font-bold py-3 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <X size={20} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageODPage;
