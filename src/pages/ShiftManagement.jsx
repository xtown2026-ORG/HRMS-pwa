import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Plus, Edit2, Trash2, Power, X, AlertCircle, Loader2 } from 'lucide-react';
import { shiftTypesApi } from '../services/attendance.api';
import { getStoredUser } from '../utils/storage';
import { toast } from 'react-hot-toast';
import Pagination from '../components/Pagination';
import ConfirmationModal from '../components/ConfirmationModal';

const EMPTY_FORM = { name: '', start_time: '09:00 AM', end_time: '06:00 PM' };
const ITEMS_PER_PAGE = 8;

const generateTimeOptions = () => {
  const options = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min = 0; min < 60; min += 30) {
      const h = hour % 12 || 12;
      const ampm = hour < 12 ? 'AM' : 'PM';
      const m = min.toString().padStart(2, '0');
      options.push(`${String(h).padStart(2, '0')}:${m} ${ampm}`);
    }
  }
  return options;
};
const TIME_OPTIONS = generateTimeOptions();
const ShiftTypeManagement = () => {
  const user = getStoredUser();
  const role = String(user?.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN' || role === 'SUPERADMIN';

  const [shiftTypes, setShiftTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, shift: null });

  const fetchShiftTypes = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await shiftTypesApi.list();
      setShiftTypes(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error('Failed to load shift types');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchShiftTypes(); }, [fetchShiftTypes]);

  const openAdd = () => {
    setEditingShift(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEdit = (shift) => {
    setEditingShift(shift);
    setFormData({ name: shift.name, start_time: shift.start_time, end_time: shift.end_time });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.name.trim()) return setFormError('Name is required');
    if (!formData.start_time) return setFormError('Start time is required');
    if (!formData.end_time) return setFormError('End time is required');
    if (formData.start_time === formData.end_time) return setFormError('Start and end time cannot be the same');

    setIsSaving(true);
    try {
      if (editingShift) {
        await shiftTypesApi.update(editingShift.id, formData);
        toast.success('Shift type updated');
      } else {
        await shiftTypesApi.create(formData);
        toast.success('Shift type created');
      }
      setIsModalOpen(false);
      fetchShiftTypes();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (shift) => {
    setConfirmModal({ isOpen: true, shift });
  };

  const confirmDelete = async () => {
    const shift = confirmModal.shift;
    if (!shift) return;
    try {
      await shiftTypesApi.remove(shift.id);
      toast.success('Shift type deleted');
      fetchShiftTypes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    } finally {
      setConfirmModal({ isOpen: false, shift: null });
    }
  };

  const handleToggleStatus = async (shift) => {
    try {
      await shiftTypesApi.updateStatus(shift.id, { is_active: !shift.is_active });
      toast.success(`Shift type ${shift.is_active ? 'deactivated' : 'activated'}`);
      fetchShiftTypes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const totalPages = Math.max(1, Math.ceil(shiftTypes.length / ITEMS_PER_PAGE));
  const paginatedShiftTypes = shiftTypes.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  return (
    <div className="layout-wrapper page-stack animate-in fade-in duration-500 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
        <div>
          <h1 className="title-text flex items-center gap-3">
            <Clock size={22} className="text-[#f59e0b]" /> 
            Shift Type Master
          </h1>
          <p className="text-gray-400 text-[12px] mt-1">Manage work shift schedules used across the system</p>
        </div>
        {isAdmin && (
          <button onClick={openAdd} className="btn-primary">
            <Plus size={18} /> Add Shift Type
          </button>
        )}
      </div>

      <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-24">
            <Loader2 className="h-10 w-10 animate-spin text-[rgb(var(--color-primary))]" />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Syncing Shift Nodes...</p>
          </div>
        ) : shiftTypes.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 text-gray-300">
              <Clock className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[15px] font-bold text-gray-800">No shift protocols defined</p>
              {isAdmin && <p className="text-[12px] text-gray-400 mt-1">Initialize your work cycles to begin tracking.</p>}
            </div>
            {isAdmin && (
              <button onClick={openAdd} className="btn-primary mt-2">
                <Plus size={18} /> Initialize First Shift
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Shift Identity</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Temporal Range</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Operational Status</th>
                  {isAdmin && <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Operations</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedShiftTypes.map((shift, idx) => (
                  <tr 
                    key={shift.id} 
                    className="group hover:bg-[rgb(var(--color-primary-soft),0.05)] transition-all duration-300 animate-reveal"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <td className="px-6 py-5 text-[11px] font-black text-gray-300 group-hover:text-[rgb(var(--color-primary))] transition-colors text-center">
                      {String((currentPage - 1) * ITEMS_PER_PAGE + idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div 
                          className="h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs shadow-sm ring-1 ring-white/20 text-white"
                          style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' }}
                        >
                          <Clock size={16} />
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none">{shift.name}</p>
                          <p className="text-[10px] text-gray-400 mt-1.5 uppercase tracking-[0.05em] font-bold">Work Cycle Profile</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-black text-gray-700 tracking-tight">{shift.start_time}</span>
                          <span className="text-[9px] font-bold text-gray-400 uppercase">Commencement</span>
                        </div>
                        <div className="h-px w-4 bg-gray-200 mt-2"></div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-black text-gray-700 tracking-tight">{shift.end_time}</span>
                          <span className="text-[9px] font-bold text-gray-400 uppercase">Conclusion</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <button 
                        onClick={() => handleToggleStatus(shift)}
                        className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                          shift.is_active 
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                            : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${shift.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        {shift.is_active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEdit(shift)}
                            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                            title="Modify Shift"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(shift)}
                            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                            title="Purge Cycle"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="px-6 py-6 bg-gray-50/30 border-t border-gray-100">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] w-full max-w-md shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">
                  {editingShift ? 'Edit Shift Type' : 'New Shift Type'}
                </h2>
                <p className="text-[12px] text-gray-400">Enter shift details</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-6 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 rounded-[10px] bg-red-50 border border-red-200 p-3 text-[13px] text-red-600">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Shift Name*
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  className="input"
                  placeholder="e.g. General, Night, Morning"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Start Time*
                  </label>
                  <select
                    value={formData.start_time}
                    onChange={(e) => setFormData((p) => ({ ...p, start_time: e.target.value }))}
                    className="input"
                  >
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    End Time*
                  </label>
                  <select
                    value={formData.end_time}
                    onChange={(e) => setFormData((p) => ({ ...p, end_time: e.target.value }))}
                    className="input"
                  >
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary flex-[2]"
                >
                  {isSaving ? <Loader2 size={20} className="animate-spin" /> : null}
                  {editingShift ? 'Save Changes' : 'Create Shift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title="Delete Shift Type"
        message={`Are you sure you want to delete "${confirmModal.shift?.name}"? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmModal({ isOpen: false, shift: null })}
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
};

export default ShiftTypeManagement;
