import React, { useState, useEffect } from 'react';
import { Users, Plus, X, Check, Loader2, Building2, Trash2, Pencil, KeyRound } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';
import { getStoredUser } from '../utils/storage';

const ITEMS_PER_PAGE = 8;

const AdminManagement = () => {
  const currentUser = getStoredUser();
  const isSuperAdmin = String(currentUser?.role || '').toUpperCase() === 'SUPERADMIN';

  const [admins, setAdmins] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null); // admin object being edited
  const [showResetForm, setShowResetForm] = useState(null);
  const [form, setForm] = useState({ name: '', username: '', password: '', company_id: '', is_active: true });
  const [editForm, setEditForm] = useState({ name: '', company_id: '', is_active: true });
  const [newPassword, setNewPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, admin: null });
  const [currentPage, setCurrentPage] = useState(1);

  const fetchData = async () => {
    if (!isSuperAdmin) return;
    setIsLoading(true);
    try {
      const [adminsRes, companiesRes] = await Promise.allSettled([
        api.get('/superadmin/admins'),
        api.get('/superadmin/companies'),
      ]);
      if (adminsRes.status === 'fulfilled') setAdmins(adminsRes.value.data?.data || []);
      if (companiesRes.status === 'fulfilled') setCompanies(companiesRes.value.data?.data || []);
    } catch (err) {
      if (err.response?.status !== 403) {
        toast.error(err.response?.data?.message || 'Failed to load admins');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (!isSuperAdmin) {
    return (
      <div className="layout-wrapper page-stack">
        <div className="card-3d bg-white p-6">
          <h1 className="text-xl font-bold text-gray-900">Access denied</h1>
          <p className="mt-2 text-sm text-gray-500">Only SuperAdmin can manage company admins.</p>
        </div>
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.post('/superadmin/admins', form);
      setShowForm(false);
      setForm({ name: '', username: '', password: '', company_id: '', is_active: true });
      fetchData();
      toast.success('Admin created successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create admin');
    } finally {
      setIsSaving(false);
    }
  };

  const openEdit = (admin) => {
    setEditingAdmin(admin);
    setEditForm({ name: admin.name, company_id: admin.company?.id || admin.company_id || '', is_active: admin.is_active });
    setShowForm(false); // close create form if open
    setShowResetForm(null);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.put(`/superadmin/admins/${editingAdmin.id}`, editForm);
      setEditingAdmin(null);
      fetchData();
      toast.success('Admin updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update admin');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAdmin = (admin) => {
    setConfirmConfig({ isOpen: true, admin });
  };

  const handleStatusChange = async (admin, nextStatus) => {
    try {
      await api.put(`/superadmin/admins/${admin.id}`, {
        name: admin.name,
        company_id: admin.company?.id || admin.company_id,
        is_active: nextStatus === 'true',
      });
      toast.success(`Admin ${nextStatus === 'true' ? 'activated' : 'deactivated'} successfully`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update admin status');
    }
  };

  const executeDeleteAdmin = async () => {
    const { admin } = confirmConfig;
    try {
      await api.delete(`/superadmin/admins/${admin.id}`);
      toast.success('Admin deleted successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete admin');
    } finally {
      setConfirmConfig({ isOpen: false, admin: null });
    }
  };

  const totalPages = Math.max(1, Math.ceil(admins.length / ITEMS_PER_PAGE));
  const paginatedAdmins = admins.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.post(`/superadmin/admins/${showResetForm}/reset-password`, { new_password: newPassword });
      setShowResetForm(null);
      setNewPassword('');
      toast.success('Password reset successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="layout-wrapper page-stack">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Admin Management</h1>
          <p className="text-gray-500 text-xs mt-1">{admins.length} administrators registered</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          <Plus size={18} /> Add Admin
        </button>
      </div>

      {showForm && (
        <div className="card-3d bg-white p-6 border-blue-100 shadow-sm">
          <h2 className="text-[16px] font-bold text-gray-900 mb-5">Create Admin Account</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: 'name', label: 'Full Name *', required: true, placeholder: 'Enter full name' },
              { key: 'username', label: 'Username *', required: true, placeholder: 'Choose a username' },
              { key: 'password', label: 'Password *', required: true, type: 'password', placeholder: '••••••••' },
            ].map(({ key, label, required, type, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">{label}</label>
                <input
                  type={type || 'text'}
                  required={required}
                  value={form[key]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="input"
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Company *</label>
              <select
                required
                value={form.company_id}
                onChange={e => setForm({ ...form, company_id: e.target.value })}
                className="input"
              >
                <option value="">Select Company</option>
                {companies.filter(c => c.is_active).map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Status</label>
              <select
                value={form.is_active ? 'true' : 'false'}
                onChange={e => setForm({ ...form, is_active: e.target.value === 'true' })}
                className="input"
              >
                <option value="true">Active (Access Granted)</option>
                <option value="false">Inactive (Access Locked)</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3 justify-end pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={isSaving} className="btn-primary px-8">
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Admin Form */}
      {editingAdmin && (
        <div className="card-3d bg-white p-6 border-blue-500/20 shadow-sm ring-1 ring-blue-500/5">
          <h2 className="text-[16px] font-bold text-gray-900 mb-5">Edit Admin — <span className="text-blue-600">@{editingAdmin.username}</span></h2>
          <form onSubmit={handleUpdate} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Full Name *</label>
              <input
                type="text"
                required
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                className="input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Company *</label>
              <select
                required
                value={editForm.company_id}
                onChange={e => setEditForm({ ...editForm, company_id: e.target.value })}
                className="input"
              >
                <option value="">Select Company</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Status</label>
              <select
                value={editForm.is_active ? 'true' : 'false'}
                onChange={e => setEditForm({ ...editForm, is_active: e.target.value === 'true' })}
                className="input"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <div className="col-span-2 flex gap-3 justify-end pt-2">
              <button type="button" onClick={() => setEditingAdmin(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={isSaving} className="btn-primary px-8">
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {showResetForm && (
        <div className="card-3d bg-white p-6 border-yellow-200">
          <h2 className="text-[16px] font-bold text-gray-900 mb-4">Reset Admin Password</h2>
          <form onSubmit={handleResetPassword} className="flex flex-col sm:flex-row gap-4 sm:items-end">
            <div className="flex-1 space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="input"
                placeholder="Enter new complex password"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={isSaving} className="btn-primary min-w-[120px]">
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                Reset
              </button>
              <button type="button" onClick={() => setShowResetForm(null)} className="icon-btn bg-gray-100 hover:bg-gray-200">
                <X size={18} />
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card-3d p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Identity</th>
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Affiliation</th>
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</th>
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                   <td colSpan="4" className="py-20 text-center">
                     <Loader2 className="animate-spin text-blue-600 mx-auto w-10 h-10" />
                   </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-20 text-center text-gray-400 font-medium">No administrators found</td>
                </tr>
              ) : paginatedAdmins.map((admin) => (
                <tr key={admin.id} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-blue-600 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-sm">
                        {admin.name?.charAt(0) || 'A'}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{admin.name}</p>
                        <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mt-1">@{admin.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {admin.company ? (
                      <span className="flex items-center gap-1.5 text-gray-600 text-xs font-semibold">
                        <Building2 size={14} className="text-blue-500" /> {admin.company.name}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-300 font-bold uppercase tracking-wider">Independent</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={admin.is_active ? 'true' : 'false'}
                      onChange={(e) => handleStatusChange(admin, e.target.value)}
                      className={`min-w-[120px] rounded-lg border px-3 py-2 text-xs font-semibold outline-none transition-colors ${
                        admin.is_active
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-red-200 bg-red-50 text-red-600'
                      }`}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                       <button
                         onClick={() => openEdit(admin)}
                         className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                         title="Edit Admin"
                       >
                         <Pencil size={16} />
                       </button>
                       <button
                         onClick={() => setShowResetForm(admin.id)}
                         className="p-2 text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-all"
                         title="Reset Password"
                       >
                         <KeyRound size={16} />
                       </button>
                       <button
                         onClick={() => handleDeleteAdmin(admin)}
                         className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                         title="Delete Admin"
                       >
                         <Trash2 size={16} />
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      <ConfirmationModal 
        isOpen={confirmConfig.isOpen}
        title="Revoke Admin Access"
        message={`Are you sure you want to permanently delete the admin account for "${confirmConfig.admin?.name}" (@${confirmConfig.admin?.username})? They will immediately lose all administrative privileges.`}
        confirmText="Revoke & Delete Account"
        onConfirm={executeDeleteAdmin}
        onCancel={() => setConfirmConfig({ isOpen: false, admin: null })}
        type="danger"
      />
    </div>
  );
};

export default AdminManagement;
