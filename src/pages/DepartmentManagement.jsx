import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  Shield,
  Loader2,
  X,
  Check,
  Layers
} from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import EmptyState from '../components/EmptyState';
import { toTitleCase } from '../utils/formatters';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';

const ITEMS_PER_PAGE = 8;

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [units, setUnits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [modal, setModal] = useState({ isOpen: false, mode: 'add', record: null });
  const [form, setForm] = useState({ name: '', unit_id: '', is_active: true });
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, id: null, name: '' });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [deptRes, branchesRes] = await Promise.all([
        api.get('/departments'),
        api.get('/units')
      ]);
      setDepartments(deptRes.data?.data || []);
      setUnits(branchesRes.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to load organizational data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredDepartments = search
    ? departments.filter((dept) => {
        const branchName = dept.unit?.unit_name || 'N/A';
        const query = search.toLowerCase();
        return (
          dept.name?.toLowerCase().includes(query) ||
          branchName.toLowerCase().includes(query)
        );
      })
    : departments;

  const totalPages = Math.max(1, Math.ceil(filteredDepartments.length / ITEMS_PER_PAGE));
  const paginatedDepartments = filteredDepartments.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const openModal = (mode = 'add', record = null) => {
    setForm({
      name: record?.name || '',
      unit_id: record?.unit_id || '',
      is_active: record ? record.is_active : true
    });
    setModal({ isOpen: true, mode, record });
  };

  const handleEdit = (dept) => openModal('edit', dept);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.unit_id) {
      toast.error('Branch selection required');
      return;
    }
    setIsSaving(true);
    try {
      if (modal.mode === 'add') {
        const res = await api.post('/departments', form);
        toast.success(res.data.message || 'Department asset deployed successfully');
      } else {
        await api.put(`/departments/${modal.record.id}`, form);
        toast.success('Department configuration updated');
      }
      setModal({ isOpen: false, mode: 'add', record: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Permission denied');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (id, name) => {
    setConfirmConfig({ isOpen: true, id, name });
  };

  const toggleStatus = async (id, nextStatus) => {
    const dept = departments.find((item) => String(item.id) === String(id));
    if (!dept) return;

    try {
      const desiredStatus = nextStatus === undefined ? !dept.is_active : nextStatus === 'true';
      await api.patch(`/departments/${id}/status`, { is_active: desiredStatus });
      toast.success(desiredStatus ? 'Department activated' : 'Department deactivated');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update department status');
    }
  };

  const executeDelete = async () => {
    const { id } = confirmConfig;
    try {
      await api.delete(`/departments/${id}`);
      toast.success('Asset decommissioned successfully');
      fetchData();
    } catch (err) {
      toast.error('Decommission failure: Active dependencies detected.');
    } finally {
      setConfirmConfig({ ...confirmConfig, isOpen: false });
    }
  };



  return (
    <div className="space-y-8 pb-32 animate-in fade-in duration-700">

      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="title-text flex items-center gap-3">
            <Layers size={22} className="text-[#f59e0b]" />
            Department Master
          </h1>
          <p className="text-gray-400 text-[12px] mt-1">Manage organizational departments and branch assignments</p>
        </div>
        
        <button onClick={() => openModal('add')} className="btn-primary">
          <Plus size={18} /> New Department
        </button>
      </div>

      {/* Global Search Interface */}
      <div className="search-box max-w-md">
        <Search className="search-icon" size={20} />
        <input 
          type="text" 
          placeholder="Search by Department or Branch name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input"
        />
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-5">
          <div className="relative">
             <div className="w-16 h-16 border-4 border-[#f59e0b]/10 border-t-[#f59e0b] rounded-full animate-spin"></div>
             <Building2 className="absolute inset-0 m-auto text-[#f59e0b]/20" size={24} />
          </div>
          <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.3em] animate-pulse">Syncing Structural Nodes...</p>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <EmptyState title="No Departments Mapped" desc="Initialize your organizational structure by adding departments to branches." icon={Layers} />
      ) : (
        <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Department Identity</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Branch Location</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Operational Status</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedDepartments.map((dept, index) => (
                  <tr 
                    key={dept.id} 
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
                          {dept.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none">{dept.name}</p>
                          <p className="text-[10px] text-gray-400 mt-1.5 uppercase tracking-[0.05em] font-bold">Organizational Unit</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Building2 size={14} className="opacity-40" />
                        <span className="text-[12px] font-bold">{dept.unit?.unit_name || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <button 
                        onClick={() => handleStatusChange(dept, !dept.is_active)}
                        className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                          dept.is_active 
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                            : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${dept.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        {dept.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal('edit', dept)}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                          title="Modify Department"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(dept.id, dept.name)}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                          title="Dissolve Unit"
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
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Deployment Modal */}
      {modal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[120] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-[40px] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-white/20">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">
                  {modal.mode === 'edit' ? 'Edit Department' : 'New Department'}
                </h2>
                <p className="text-[12px] text-gray-400">Enter department details</p>
              </div>
              <button onClick={() => setModal({ isOpen: false })} className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-all">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Department Name*</label>
                <input 
                  required 
                  autoFocus 
                  type="text" 
                  value={form.name} 
                  onChange={e => setForm({...form, name: e.target.value})} 
                  onBlur={e => setForm({...form, name: toTitleCase(e.target.value)})}
                  className="input" 
                  placeholder="e.g. Operations" 
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Branch*</label>
                <select 
                  required 
                  disabled={modal.mode === 'edit'}
                  value={form.unit_id} 
                  onChange={e => setForm({...form, unit_id: e.target.value})} 
                  className="input"
                >
                  <option value="">Select Branch</option>
                  {modal.mode === 'add' && <option value="ALL">ALL BRANCHES</option>}
                  {units.map(u => (
                    <option key={u.id} value={u.id}>{u.unit_name}</option>
                  ))}
                </select>
              </div>
                
                {form.unit_id === 'ALL' && (
                  <div className="mt-4 p-5 bg-[#f59e0b] text-white rounded-2xl animate-in slide-in-from-top-3 duration-500 shadow-lg shadow-amber-200">
                    <p className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                       <Shield size={16} /> Bulk Infrastructure Deployment
                    </p>
                    <p className="text-[11px] font-medium leading-relaxed opacity-90 mt-2">
                       This operation will initialize the specified department across all authorized enterprise units simultaneously.
                    </p>
                  </div>
                )}

              {modal.mode === 'edit' && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</label>
                  <select value={form.is_active ? 'true' : 'false'} onChange={e => setForm({...form, is_active: e.target.value === 'true'})} className="input">
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setModal({ isOpen: false })} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving} className="btn-primary flex-[2]">
                  {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} 
                  {modal.mode === 'edit' ? 'Update' : (form.unit_id === 'ALL' ? 'Global Add' : 'Add Department')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal 
        isOpen={confirmConfig.isOpen}
        title="Infrastructure Decommission"
        message={`Terminate functional node "${confirmConfig.name}"? This will prune the structural linkage from this specific unit. Ensure no active personnel are currently assigned.`}
        confirmText="Confirm Pruning"
        onConfirm={executeDelete}
        onCancel={() => setConfirmConfig({ ...confirmConfig, isOpen: false })}
        type="danger"
      />
    </div>
  );
};

export default DepartmentManagement;
