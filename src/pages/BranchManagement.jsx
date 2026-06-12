import React, { useState, useEffect } from 'react';
import { Building, Plus, Search, Edit2, Trash2, ArrowRightLeft, Loader2, X, Check, Building2, MapPin, Users } from 'lucide-react';
import api from '../services/api';
import { branchApi, unitApi } from '../services/attendance.api';
import { toast } from 'react-hot-toast';
import EmptyState from '../components/EmptyState';
import { toTitleCase } from '../utils/formatters';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';

const ITEMS_PER_PAGE = 8;

const BranchManagement = () => {
  const [branches, setBranches] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  // Modals state
  const [branchModal, setBranchModal] = useState({ isOpen: false, mode: 'add', record: null });
  const [transferModal, setTransferModal] = useState({ isOpen: false });

  // Form states
  const [branchForm, setBranchForm] = useState({ unit_name: '', code: '', is_active: true });
  const [transferForm, setTransferForm] = useState({ from_branch_id: '', to_branch_id: '', employee_ids: [], reason: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingEmps, setIsFetchingEmps] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, id: null, name: '' });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [branchesRes, usersRes] = await Promise.all([
        branchApi.getBranches(),
        api.get('/users').catch(() => ({ data: { data: [] } }))
      ]);
      setBranches(branchesRes.data.data || []);
      // Only keep actual users for transfer selection
      const allUsers = usersRes.data.data || [];
      setEmployees(allUsers.filter(u => u.role === 'USER' && u.is_active !== false));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load branches');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- BRANCH CRUD ---
  const openBranchModal = (mode = 'add', record = null) => {
    setBranchForm({
      unit_name: record?.unit_name || '',
      code: record?.code || '',
      is_active: record ? record.is_active : true
    });
    setBranchModal({ isOpen: true, mode, record });
  };

  const handleBranchSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        name: branchForm.unit_name,
        code: branchForm.code,
        is_active: branchForm.is_active
      };

      if (branchModal.mode === 'add') {
        await branchApi.createBranch(payload);
        toast.success('Branch created successfully');
      } else {
        await branchApi.updateBranch(branchModal.record.id, payload);
        toast.success('Branch updated successfully');
      }
      setBranchModal({ isOpen: false, mode: 'add', record: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save branch');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBranch = (id, name) => {
    setConfirmConfig({ isOpen: true, id, name });
  };

  const handleStatusChange = async (branch, nextStatus) => {
    try {
      await branchApi.updateBranchStatus(branch.id, { is_active: nextStatus === 'true' });
      toast.success(nextStatus === 'true' ? 'Branch activated successfully' : 'Branch deactivated successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update branch status');
    }
  };

  const executeDeleteBranch = async () => {
    const { id } = confirmConfig;
    try {
      await branchApi.deleteBranch(id);
      toast.success('Branch deleted successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete branch. It might be in use.');
    } finally {
      setConfirmConfig({ ...confirmConfig, isOpen: false });
    }
  };

  // --- BRANCH TRANSFER ---
  const openTransferModal = () => {
    setTransferForm({ from_branch_id: '', to_branch_id: '', employee_ids: [], reason: '' });
    setEmployees([]); // Clear employees until "From Branch" is chosen
    setTransferModal({ isOpen: true });
  };

  const fetchEmployeesByBranch = async (branchId) => {
    if (!branchId) {
      setEmployees([]);
      return;
    }
    setIsFetchingEmps(true);
    try {
      const res = await api.get(`/users?unit_id=${branchId}&is_active=true&role=USER`);
      setEmployees(res.data.data || []);
      setTransferForm(prev => ({ ...prev, employee_ids: [] })); // Clear selection on unit change
    } catch (err) {
      console.error(err);
      toast.error('Failed to load employees for this branch');
    } finally {
      setIsFetchingEmps(false);
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (transferForm.employee_ids.length === 0) {
      toast.error('Please select at least one employee');
      return;
    }
    if (transferForm.from_branch_id === transferForm.to_branch_id) {
       toast.error('Source and Destination branches must be different');
       return;
    }

    setIsSaving(true);
    try {
      const payload = {
        employeeIds: transferForm.employee_ids,
        fromUnitId: parseInt(transferForm.from_branch_id),
        toUnitId: parseInt(transferForm.to_branch_id),
        reason: transferForm.reason
      };
      await unitApi.transferUser(payload);
      toast.success('Employees transferred successfully');
      setTransferModal({ isOpen: false });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to transfer employees');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleEmployeeSelect = (id) => {
    setTransferForm(prev => {
      const isSelected = prev.employee_ids.includes(id);
      if (isSelected) {
        return { ...prev, employee_ids: prev.employee_ids.filter(e => e !== id) };
      } else {
        return { ...prev, employee_ids: [...prev.employee_ids, id] };
      }
    });
  };

  const selectAllEmployees = () => {
    if (transferForm.employee_ids.length === employees.length) {
      setTransferForm(prev => ({ ...prev, employee_ids: [] }));
    } else {
      setTransferForm(prev => ({ ...prev, employee_ids: employees.map(e => e.id) }));
    }
  };

  // --- RENDER ---
  const filteredBranches = search ? branches.filter(u => 
    u.unit_name?.toLowerCase().includes(search.toLowerCase()) || 
    u.code?.toLowerCase().includes(search.toLowerCase())
  ) : branches;

  const totalPages = Math.max(1, Math.ceil(filteredBranches.length / ITEMS_PER_PAGE));
  const paginatedBranches = filteredBranches.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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
            <Building size={22} className="text-[#f59e0b]" />
            Branch Master
          </h1>
          <p className="text-gray-400 text-[12px] mt-1">Manage physical locations and internal transfers</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={openTransferModal} className="btn-secondary">
            <ArrowRightLeft size={18} /> Transfer Staff
          </button>
          <button onClick={() => openBranchModal('add')} className="btn-primary">
            <Plus size={18} /> New Branch
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="search-box max-w-md">
        <Search className="search-icon" size={20} />
        <input 
          type="text" 
          placeholder="Search branches by name or code..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input"
        />
      </div>

      {/* Branches Table */}
      {isLoading ? (
        <div className="flex flex-col items-center gap-3 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#f59e0b]" />
          <p className="text-[13px] text-[#6b7280]">Synchronizing branch network...</p>
        </div>
      ) : filteredBranches.length === 0 ? (
        <EmptyState title="No Branches Found" desc="Start by creating your first business location." icon={Building} />
      ) : (
        <div className="card-3d overflow-hidden p-0 border-none shadow-xl bg-white/80 backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Branch Identity</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Location Details</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Status</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedBranches.map((branch, index) => (
                  <tr 
                    key={branch.id} 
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
                          {branch.unit_name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none">{branch.unit_name}</p>
                          <p className="text-[10px] text-gray-400 mt-1.5 uppercase tracking-[0.05em] font-bold">Branch ID: {branch.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin size={14} className="opacity-40" />
                        <span className="text-[12px] font-bold">Physical Location</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <button 
                        onClick={() => handleStatusChange(branch, !branch.is_active ? 'true' : 'false')}
                        className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                          branch.is_active 
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                            : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${branch.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        {branch.is_active ? 'Active' : 'Closed'}
                      </button>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBranchModal('edit', branch)}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                          title="Modify Branch"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBranch(branch.id, branch.unit_name)}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                          title="Decommission Branch"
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

      {/* Create / Edit Branch Modal */}
      {branchModal.isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] w-full max-w-sm shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">
                  {branchModal.mode === 'edit' ? 'Edit Branch' : 'New Branch'}
                </h2>
                <p className="text-[12px] text-gray-400">Enter branch details</p>
              </div>
              <button
                onClick={() => setBranchModal({ isOpen: false })}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleBranchSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Branch Name*</label>
                <input 
                  required 
                  autoFocus 
                  type="text" 
                  value={branchForm.unit_name} 
                  onChange={e => setBranchForm({...branchForm, unit_name: e.target.value})} 
                  onBlur={e => setBranchForm({...branchForm, unit_name: toTitleCase(e.target.value)})}
                  className="input" 
                  placeholder="e.g. Chennai Office" 
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Branch Code*</label>
                <input required type="text" value={branchForm.code} onChange={e => setBranchForm({...branchForm, code: e.target.value})} className="input uppercase" placeholder="e.g. CHN-01" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</label>
                <select value={branchForm.is_active ? 'true' : 'false'} onChange={e => setBranchForm({...branchForm, is_active: e.target.value === 'true'})} className="input">
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setBranchModal({ isOpen: false })} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving} className="btn-primary flex-[2]">
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branch Transfer Modal */}
      {transferModal.isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] w-full max-w-2xl shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">Branch Relocation</h2>
                <p className="text-[12px] text-gray-400">Transfer staff between branches</p>
              </div>
              <button
                onClick={() => setTransferModal({ isOpen: false })}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleTransferSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-8 overflow-y-auto flex-1 space-y-6 bg-gray-50/30">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* From Branch */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Source Branch*</label>
                    <select 
                      required 
                      value={transferForm.from_branch_id} 
                      onChange={e => {
                        const val = e.target.value;
                        setTransferForm({...transferForm, from_branch_id: val});
                        fetchEmployeesByBranch(val);
                      }} 
                      className="input"
                    >
                      <option value="">Select Branch</option>
                      {branches.map(u => (
                        <option key={u.id} value={u.id}>{u.unit_name} ({u.code})</option>
                      ))}
                    </select>
                  </div>

                  {/* To Branch */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Destination Branch*</label>
                    <select 
                      required 
                      value={transferForm.to_branch_id} 
                      onChange={e => setTransferForm({...transferForm, to_branch_id: e.target.value})} 
                      className="input"
                    >
                      <option value="">Select Branch</option>
                      {branches.filter(u => u.is_active && String(u.id) !== String(transferForm.from_branch_id)).map(u => (
                        <option key={u.id} value={u.id}>{u.unit_name} ({u.code})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Select Staff ({transferForm.employee_ids.length})</p>
                    <button type="button" disabled={!transferForm.from_branch_id} onClick={selectAllEmployees} className="text-[11px] font-bold text-[#f59e0b] hover:text-[#92400e] disabled:opacity-50">
                      {transferForm.employee_ids.length === employees.length && employees.length > 0 ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  
                  <div className={`bg-white border border-[#e5e7eb] rounded-xl overflow-hidden min-h-[250px] h-[250px] flex flex-col ${!transferForm.from_branch_id ? 'opacity-50 grayscale bg-[#f9fafb]' : ''}`}>
                    {!transferForm.from_branch_id ? (
                      <div className="flex flex-col items-center justify-center flex-1 p-8 text-center">
                        <Users size={32} className="mb-2 text-gray-300" />
                        <p className="text-gray-500 text-sm">Select source branch to view staff</p>
                      </div>
                    ) : isFetchingEmps ? (
                      <div className="flex flex-col items-center justify-center flex-1 gap-4">
                        <Loader2 className="animate-spin text-[#f59e0b] w-8 h-8" />
                        <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Loading Personnel...</p>
                      </div>
                    ) : employees.length === 0 ? (
                      <div className="flex flex-col items-center justify-center flex-1 p-8 text-center text-[#6b7280]">
                        <Users size={40} className="mb-4 opacity-50" />
                        <p className="font-bold text-sm text-[#111827]">No active staff found in this branch</p>
                        <p className="text-xs mt-1">Check the employee dashboard for inactive records.</p>
                      </div>
                    ) : (
                      <div className="overflow-y-auto divide-y divide-[#f1f5f9]">
                        {employees.map(emp => {
                          const isSelected = transferForm.employee_ids.includes(emp.id);
                          return (
                           <div key={emp.id} onClick={() => toggleEmployeeSelect(emp.id)} className={`flex flex-row items-center gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors ${isSelected ? 'bg-amber-50/50' : ''}`}>
                             <div className={`w-6 h-6 rounded-[8px] flex justify-center items-center shrink-0 border-2 transition-all ${isSelected ? 'bg-[#f59e0b] border-[#f59e0b] scale-110 shadow-md' : 'border-[#e5e7eb] bg-white'}`}>
                               {isSelected && <Check size={14} className="text-white font-black" />}
                             </div>
                             <div className="flex-1 min-w-0">
                               <p className="font-extrabold text-[#111827] text-[14px] truncate leading-tight uppercase">{emp.name} {emp.surname || ''}</p>
                               <div className="flex items-center gap-2 mt-1">
                                 <p className="text-[10px] font-black text-[#6b7280] uppercase tracking-widest">{emp.employee_code || 'No ID'}</p>
                                 <span className="h-1 w-1 bg-gray-200 rounded-full"></span>
                                 <p className="text-[10px] font-black text-[#f59e0b] uppercase tracking-widest truncate">{emp.designationInfo?.name || emp.designation || 'Specialist'}</p>
                               </div>
                             </div>
                           </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Reason */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Reason</label>
                  <textarea value={transferForm.reason} onChange={e => setTransferForm({...transferForm, reason: e.target.value})} placeholder="Reason for transfer..." className="input h-20 py-2" />
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3 bg-white">
                <button type="button" onClick={() => setTransferModal({ isOpen: false })} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving || transferForm.employee_ids.length === 0 || !transferForm.to_branch_id || !transferForm.from_branch_id || transferForm.from_branch_id === transferForm.to_branch_id} className="btn-primary flex-[2]">
                  {isSaving ? <Loader2 size={20} className="animate-spin" /> : <ArrowRightLeft size={18} />} Transfer Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmationModal 
        isOpen={confirmConfig.isOpen}
        title="Sanitized Archive"
        message={`Are you sure you want to permanently delete the branch "${confirmConfig.name}"? This action cannot be undone if personnel or attendance logs are mapped.`}
        confirmText="Confirm Permanent Delete"
        onConfirm={executeDeleteBranch}
        onCancel={() => setConfirmConfig({ ...confirmConfig, isOpen: false })}
        type="danger"
      />
    </div>
  );
};

export default BranchManagement;
