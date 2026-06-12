import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Search, Edit2, Trash2, Loader2, X, Check, Building2 } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import EmptyState from '../components/EmptyState';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';

const ITEMS_PER_PAGE = 8;

const DesignationManagement = () => {
  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  // Modal state
  const [modal, setModal] = useState({ isOpen: false, mode: 'add', record: null });

  // Form states
  const [form, setForm] = useState({ name: '', department_id: '', is_active: true });
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, id: null, name: '' });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [desigRes, deptsRes] = await Promise.all([
        api.get('/designations'),
        api.get('/departments')
      ]);
      setDesignations(desigRes.data?.data || []);
      setDepartments(deptsRes.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to load designation data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openModal = (mode = 'add', record = null) => {
    setForm({
      name: record?.name || '',
      department_id: record?.department_id || '',
      is_active: record ? record.is_active : true
    });
    setModal({ isOpen: true, mode, record });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.department_id) {
      toast.error('Please select a department');
      return;
    }
    setIsSaving(true);
    try {
      if (modal.mode === 'add') {
        await api.post('/designations', form);
        toast.success('Designation created successfully');
      } else {
        await api.put(`/designations/${modal.record.id}`, form);
        toast.success('Designation updated successfully');
      }
      setModal({ isOpen: false, mode: 'add', record: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save designation');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (id, name) => {
    setConfirmConfig({ isOpen: true, id, name });
  };

  const handleStatusChange = async (desig, nextStatus) => {
    try {
      await api.patch(`/designations/${desig.id}/status`, {
        is_active: nextStatus === 'true',
      });
      toast.success(nextStatus === 'true' ? 'Designation activated successfully' : 'Designation deactivated successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update designation status');
    }
  };

  const executeDelete = async () => {
    const { id } = confirmConfig;
    try {
      await api.delete(`/designations/${id}`);
      toast.success('Designation deleted successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete designation. It might be in use.');
    } finally {
      setConfirmConfig({ ...confirmConfig, isOpen: false });
    }
  };

  const filteredDesig = search ? designations.filter(d => 
    d.name?.toLowerCase().includes(search.toLowerCase()) || 
    d.department?.name?.toLowerCase().includes(search.toLowerCase())
  ) : designations;

  const totalPages = Math.max(1, Math.ceil(filteredDesig.length / ITEMS_PER_PAGE));
  const paginatedDesignations = filteredDesig.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);



  return (
    <div className="layout-wrapper page-stack pb-24 animate-in fade-in duration-500">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
        <div>
          <h1 className="title-text flex items-center gap-3">
            <Briefcase size={22} className="text-[#f59e0b]" /> 
            Designation Master
          </h1>
          <p className="text-gray-400 text-[12px] mt-1">Manage professional roles and job titles across branches</p>
        </div>
        
        <button onClick={() => openModal('add')} className="btn-primary">
          <Plus size={18} /> New Designation
        </button>
      </div>

      {/* Search Interface */}
      <div className="search-box max-w-md">
        <Search className="search-icon" size={20} />
        <input 
          type="text" 
          placeholder="Search by title or department..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input"
        />
      </div>

      {/* Designations Table */}
      {isLoading ? (
        <div className="flex flex-col items-center gap-3 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#f59e0b]" />
          <p className="text-[13px] text-[#6b7280]">Loading designation hierarchy...</p>
        </div>
      ) : filteredDesig.length === 0 ? (
        <EmptyState title="No Designations Found" desc="Create job titles to categorize your workforce properly." icon={Briefcase} />
      ) : (
        <div className="card-3d overflow-hidden p-0 border-none shadow-xl bg-white/80 backdrop-blur-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Designation & Rank</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Visibility Status</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {paginatedDesignations.map((designation, index) => (
                <tr 
                  key={designation.id} 
                  className="group hover:bg-[rgb(var(--color-primary-soft),0.05)] transition-all duration-300 animate-reveal"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <td className="px-6 py-5 text-[11px] font-black text-gray-300 group-hover:text-[rgb(var(--color-primary))] transition-colors text-center">
                    {String((currentPage - 1) * ITEMS_PER_PAGE + index + 1).padStart(2, '0')}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div 
                        className="h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs shadow-sm ring-1 ring-white/20 text-white"
                        style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' }}
                      >
                        {designation.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none">{designation.name}</p>
                        <p className="text-[10px] text-gray-400 mt-1.5 uppercase tracking-[0.05em] font-bold">Professional Rank</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <button 
                      onClick={() => handleStatusChange(designation, !designation.is_active)}
                      className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                        designation.is_active 
                          ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                          : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${designation.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                      {designation.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openModal('edit', designation)}
                        className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                        title="Modify Title"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(designation.id, designation.name)}
                        className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                        title="Prune Rank"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Modal Interface */}
      {modal.isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] w-full max-w-sm shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">
                  {modal.mode === 'edit' ? 'Edit Designation' : 'New Designation'}
                </h2>
                <p className="text-[12px] text-gray-400">Enter designation details</p>
              </div>
              <button
                onClick={() => setModal({ isOpen: false })}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Designation Title*</label>
                <input required autoFocus type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input" placeholder="e.g. Senior Manager" />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Department*</label>
                <select required value={form.department_id} onChange={e => setForm({...form, department_id: e.target.value})} className="input">
                  <option value="">Select Department</option>
                  {departments.filter(d => d.is_active || modal.mode === 'edit').map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.unit?.unit_name || 'N/A'})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</label>
                <select value={form.is_active ? 'true' : 'false'} onChange={e => setForm({...form, is_active: e.target.value === 'true'})} className="input">
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setModal({ isOpen: false })} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving} className="btn-primary flex-[2]">
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} 
                  {modal.mode === 'edit' ? 'Save Changes' : 'Create Designation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal 
        isOpen={confirmConfig.isOpen}
        title="Prune Professional Role"
        message={`Are you sure you want to permanently delete the job title "${confirmConfig.name}"? This action cannot be undone if personnel are currently assigned to this role.`}
        confirmText="Confirm Permanent Delete"
        onConfirm={executeDelete}
        onCancel={() => setConfirmConfig({ ...confirmConfig, isOpen: false })}
        type="danger"
      />
    </div>
  );
};

export default DesignationManagement;
