import React, { useState, useEffect } from 'react';
import { Building2, Plus, Pencil, Power, X, Check, Loader2, Trash2 } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import ConfirmationModal from '../components/ConfirmationModal';
import { cn } from '../utils/cn';
import { getStoredUser } from '../utils/storage';

const CompanyManagement = () => {
  const currentUser = getStoredUser();
  const isSuperAdmin = String(currentUser?.role || '').toUpperCase() === 'SUPERADMIN';

  const [companies, setCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    email: '',
    gst_no: '',
    is_active: true,
    admin_name: '',
    admin_username: '',
    admin_password: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, company: null });

  const fetchCompanies = async () => {
    if (!isSuperAdmin) return;
    setIsLoading(true);
    try {
      const res = await api.get('/superadmin/companies');
      setCompanies(res.data?.data || []);
    } catch (err) {
      if (err.response?.status !== 403) {
        toast.error(err.response?.data?.message || 'Failed to load companies');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchCompanies(); }, []);

  if (!isSuperAdmin) {
    return (
      <div className="layout-wrapper page-stack">
        <div className="card-3d bg-white p-6">
          <h1 className="text-xl font-bold text-gray-900">Access denied</h1>
          <p className="mt-2 text-sm text-gray-500">Only SuperAdmin can manage companies.</p>
        </div>
      </div>
    );
  }

  const openCreate = () => {
    setEditingCompany(null);
    setForm({
      name: '',
      code: '',
      address: '',
      phone: '',
      email: '',
      gst_no: '',
      is_active: true,
      admin_name: '',
      admin_username: '',
      admin_password: '',
    });
    setShowForm(true);
  };

  const openEdit = (company) => {
    setEditingCompany(company);
    setForm({
      name: company.name,
      code: company.code || '',
      address: company.address || '',
      phone: company.phone || '',
      email: company.email || '',
      gst_no: company.gst_no || '',
      is_active: company.is_active,
      admin_name: '',
      admin_username: '',
      admin_password: '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const { admin_name, admin_username, admin_password, ...companyPayload } = form;
      if (editingCompany) {
        await api.put(`/superadmin/companies/${editingCompany.id}`, companyPayload);
      } else {
        await api.post('/superadmin/companies', form);
      }
      setShowForm(false);
      fetchCompanies();
      toast.success(editingCompany ? 'Company updated successfully' : 'Company created successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save company');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (company) => {
    await api.put(`/superadmin/companies/${company.id}`, { is_active: !company.is_active });
    toast.success(`${company.name} status updated`);
    fetchCompanies();
  };

  const handleDeleteCompany = (company) => {
    setConfirmConfig({ isOpen: true, company });
  };

  const executeDeleteCompany = async () => {
    const { company } = confirmConfig;
    try {
      await api.delete(`/superadmin/companies/${company.id}`);
      toast.success('Company deleted successfully');
      fetchCompanies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete company');
    } finally {
      setConfirmConfig({ isOpen: false, company: null });
    }
  };

  return (
    <div className="layout-wrapper page-stack">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Company Management</h1>
          <p className="text-gray-500 text-xs mt-1">{companies.length} organizations registered</p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary"
        >
          <Plus size={18} /> Add Company
        </button>
      </div>

      {showForm && (
        <div className="card-3d bg-white p-6 border-blue-100 shadow-sm">
          <h2 className="text-[16px] font-bold text-gray-900 mb-5">{editingCompany ? 'Edit Company' : 'New Company'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: 'name', label: 'Company Name *', required: true, placeholder: 'Official name' },
              { key: 'code', label: 'Company Code (optional)', placeholder: 'Short code' },
              { key: 'email', label: 'Email', placeholder: 'contact@company.com' },
              { key: 'gst_no', label: 'GST No', placeholder: 'GST identification' },
            ].map(({ key, label, required, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">{label}</label>
                <input
                  type={key === 'email' ? 'email' : 'text'}
                  required={required}
                  value={form[key]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="input"
                />
              </div>
            ))}

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                pattern="\d{10}"
                maxLength={10}
                placeholder="10-digit number"
                className={cn("input", form.phone && form.phone.length !== 10 && 'border-red-500/40 focus:border-red-500')}
              />
              {form.phone && form.phone.length !== 10 && form.phone.length > 0 && (
                <p className="text-red-500 text-[9px] font-bold mt-1 uppercase tracking-tight">Must be 10 digits ({form.phone.length}/10)</p>
              )}
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Status</label>
              <select
                value={form.is_active ? 'true' : 'false'}
                onChange={e => setForm({ ...form, is_active: e.target.value === 'true' })}
                className="input"
              >
                <option value="true">Active (Access Granted)</option>
                <option value="false">Inactive (Suspended)</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                className="input"
                placeholder="Phyiscal location"
              />
            </div>

            {!editingCompany && (
              <div className="sm:col-span-2 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Primary Admin Credentials</h3>
                  <p className="text-xs text-gray-500 mt-1">This admin will log into the company account right after setup.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Admin Name *</label>
                    <input
                      type="text"
                      required={!editingCompany}
                      value={form.admin_name}
                      onChange={e => setForm({ ...form, admin_name: e.target.value })}
                      className="input"
                      placeholder="Primary admin full name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Admin Username *</label>
                    <input
                      type="text"
                      required={!editingCompany}
                      value={form.admin_username}
                      onChange={e => setForm({ ...form, admin_username: e.target.value })}
                      className="input"
                      placeholder="Choose admin username"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Admin Password *</label>
                    <input
                      type="password"
                      required={!editingCompany}
                      value={form.admin_password}
                      onChange={e => setForm({ ...form, admin_password: e.target.value })}
                      className="input"
                      placeholder="Create secure password"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="sm:col-span-2 flex gap-3 justify-end pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={isSaving} className="btn-primary px-8">
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                {editingCompany ? 'Update Details' : 'Register Organization'}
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
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Identifiers</th>
                <th className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Service Status</th>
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
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-20 text-center text-gray-400 font-medium">No organizations found</td>
                </tr>
              ) : companies.map((company) => (
                <tr key={company.id} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center ring-1 ring-blue-100">
                        <Building2 size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{company.name}</p>
                        <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mt-1">CODE: {company.code || 'N/A'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-600 text-xs font-semibold">ID: {company.id}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                      company.is_active ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20' : 'bg-red-50 text-red-500 ring-1 ring-red-500/20'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${company.is_active ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                      {company.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                       <button 
                         onClick={() => openEdit(company)} 
                         className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                         title="Edit Details"
                       >
                         <Pencil size={16} />
                       </button>
                       <button 
                         onClick={() => toggleStatus(company)} 
                         className="p-2 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                         title={company.is_active ? 'Deactivate' : 'Activate'}
                       >
                         <Power size={16} />
                       </button>
                       <button 
                         onClick={() => handleDeleteCompany(company)} 
                         className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                         title="Delete Tenant"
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

      <ConfirmationModal 
        isOpen={confirmConfig.isOpen}
        title="Delete Tenant Organization"
        message={`Are you sure you want to permanently delete the company "${confirmConfig.company?.name}"? All associated units, departments, and personnel records will be archived.`}
        confirmText="Confirm Archive & Delete"
        onConfirm={executeDeleteCompany}
        onCancel={() => setConfirmConfig({ isOpen: false, company: null })}
        type="danger"
      />
    </div>
  );
};

export default CompanyManagement;
