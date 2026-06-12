import React, { useState, useEffect } from 'react';
import { odApi } from '../services/od.api';
import toast from 'react-hot-toast';
import { Calendar, Send, History, Clock, CheckCircle, XCircle } from 'lucide-react';

const ApplyODPage = () => {
  const [formData, setFormData] = useState({
    from_date: '',
    to_date: '',
    reason: ''
  });
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [fetching, setFetching] = useState(true);

  const fetchHistory = async () => {
    try {
      const res = await odApi.list();
      if (res.data?.success) setHistory(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await odApi.apply(formData);
      if (res.data?.success) {
        toast.success("OD Request submitted successfully");
        setFormData({ from_date: '', to_date: '', reason: '' });
        fetchHistory();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Form Section */}
        <div className="flex-1 bg-white p-6 rounded-3xl shadow-xl border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(var(--color-primary), 0.1)' }}>
              <Calendar style={{ color: 'rgb(var(--color-primary))' }} size={24} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">Apply On-Duty</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">From Date</label>
                <input
                  type="date"
                  required
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 transition-all outline-none"
                  style={{ '--tw-ring-color': 'rgba(var(--color-primary), 0.5)' }}
                  value={formData.from_date}
                  onChange={(e) => setFormData({ ...formData, from_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">To Date</label>
                <input
                  type="date"
                  required
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 transition-all outline-none"
                  style={{ '--tw-ring-color': 'rgba(var(--color-primary), 0.5)' }}
                  value={formData.to_date}
                  onChange={(e) => setFormData({ ...formData, to_date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-600">Reason / Destination</label>
              <textarea
                required
                placeholder="e.g., Client visit at Tech Park"
                rows={3}
                className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 transition-all outline-none"
                style={{ '--tw-ring-color': 'rgba(var(--color-primary), 0.5)' }}
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full shadow-lg"
            >
              {loading ? "Submitting..." : <><Send size={18} /> Submit Application</>}
            </button>
          </form>
        </div>

        {/* History Section */}
        <div className="w-full md:w-[400px] space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <History size={20} className="text-slate-500" />
            <h2 className="text-lg font-bold text-slate-700">Recent Applications</h2>
          </div>

          <div className="space-y-3">
            {fetching ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl" />)}
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No OD history found
              </div>
            ) : (
              history.map((req) => (
                <div key={req.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'rgb(var(--color-primary))' }}>
                      {req.from_date} - {req.to_date}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      req.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                      req.status === 'REJECTED' ? 'bg-rose-100 text-rose-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 font-medium line-clamp-2">{req.reason}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplyODPage;
