import React, { useState, useEffect, useCallback } from 'react';
import { UserCircle, Plus, Edit2, Trash2, Shield, Mail, KeyRound, X, Loader2, Search, Filter, Check, UserPlus } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';

const ROLES = ['ADMIN', 'USER', 'EMPLOYEE'];
const ITEMS_PER_PAGE = 8;

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [editUserId, setEditUserId] = useState(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER',
    employee_id: ''
  });
  
  const [resetForm, setResetForm] = useState({
    id: null,
    new_password: ''
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [userRes, empRes] = await Promise.all([
        api.get('/users'),
        api.get('/employees')
      ]);
      
      setUsers(userRes.data?.data || []);
      setEmployees(empRes.data?.data || []);
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = editUserId
        ? await api.put(`/users/${editUserId}`, {
            name: form.name,
            email: form.email,
            role: form.role,
            employee_id: form.employee_id || null,
            ...(form.password ? { password: form.password } : {}),
          })
        : await api.post('/users', form);
      if (res.data.success) {
        toast.success(editUserId ? 'User updated successfully' : 'User created successfully');
        setIsModalOpen(false);
        setForm({ name: '', email: '', password: '', role: 'USER', employee_id: '' });
        setEditUserId(null);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (editUserId ? 'Failed to update user' : 'Failed to create user'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditUser = (user) => {
    setEditUserId(user.id);
    setForm({
      name: user.employeeInfo?.name || user.name || '',
      email: user.email || user.username || '',
      password: '',
      role: user.role || 'USER',
      employee_id: user.employee_id || ''
    });
    setIsModalOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!deleteTargetUser) return;
    try {
      await api.delete(`/users/${deleteTargetUser.id}`);
      toast.success('User deleted successfully');
      setDeleteTargetUser(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.post(`/users/${resetForm.id}/reset-password`, { new_password: resetForm.new_password });
      toast.success('Password reset successful');
      setIsResetModalOpen(false);
      setResetForm({ id: null, new_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (id, currentStatus) => {
    try {
      await api.patch(`/users/${id}/status`, { is_active: !currentStatus });
      toast.success('User status updated');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = u.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      u.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = filterRole === 'all' ? true : u.role === filterRole;
    return matchSearch && matchRole;
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterRole]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1200px] mx-auto px-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
        <div>
          <h1 className="title-text flex items-center gap-3">
            <UserCircle size={22} className="text-blue-600" /> User Security & Access
          </h1>
          <p className="text-gray-400 text-[12px] mt-1">Manage system credentials and role permissions</p>
        </div>
        <button 
          onClick={() => { setEditUserId(null); setIsModalOpen(true); }}
          className="btn-primary"
        >
          <UserPlus size={18} /> New User
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="search-box flex-1">
          <Search className="search-icon" size={20} />
          <input 
            type="text" 
            placeholder="Search by username or email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input"
          />
        </div>
        <div className="w-full md:w-48">
          <select 
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="input"
          >
            <option value="all">All Roles</option>
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      <div className="card-3d overflow-hidden p-0 border-none shadow-xl bg-white/80 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Identity & Credentials</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Security Role</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Linked Profile</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Account Status</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="py-24 text-center">
                    <Loader2 className="animate-spin text-[rgb(var(--color-primary))] mx-auto w-10 h-10 opacity-50" />
                    <p className="text-xs text-gray-400 mt-4 font-medium">Securing access logs...</p>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-24 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-gray-300">
                      <Search size={40} className="opacity-20" />
                      <p className="text-sm font-semibold">No credentials matched your search</p>
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.map((user, idx) => (
                <tr key={user.id} className="group hover:bg-[rgb(var(--color-primary-soft),0.05)] transition-colors">
                  <td className="px-6 py-5 text-[11px] font-black text-gray-300 group-hover:text-[rgb(var(--color-primary))] transition-colors text-center">
                    {String((currentPage - 1) * ITEMS_PER_PAGE + idx + 1).padStart(2, '0')}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div 
                        className="h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs shadow-sm ring-1 ring-white/20 text-white"
                        style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)' }}
                      >
                        {user.username?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors">{user.username}</p>
                        <p className="text-[10px] text-gray-400 font-medium leading-none mt-1">{user.email || 'No email provided'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-sm ${
                      user.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100' : 
                      user.role === 'USER' ? 'bg-sky-50 text-sky-600 ring-1 ring-sky-100' : 'bg-slate-50 text-slate-500 ring-1 ring-slate-100'
                    }`}>
                      <Shield size={10} className="opacity-70" />
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    {user.employee_id ? (
                      <div className="flex flex-col gap-0.5">
                        <p className="text-[12px] font-bold text-gray-700">{user.employeeInfo?.name}</p>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                          <p className="text-gray-400 text-[10px] font-bold tracking-tight">{user.employeeInfo?.employee_code}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[9px] text-gray-300 font-black uppercase tracking-[0.1em] px-2 py-1 bg-gray-50 rounded-md">UNLINKED ACCOUNT</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <button 
                      onClick={() => toggleStatus(user.id, user.is_active)}
                      className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                        user.is_active 
                          ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                          : 'bg-rose-50 text-rose-500 hover:bg-rose-100 shadow-[0_2px_10px_rgba(244,63,94,0.1)]'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                      {user.is_active ? 'Active' : 'Locked'}
                    </button>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-end gap-1.5">
                       <button 
                         onClick={() => handleEditUser(user)}
                         className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                         title="Edit Settings"
                       >
                         <Edit2 size={15} />
                       </button>
                       <button 
                         onClick={() => {
                            setResetForm({ id: user.id, new_password: '' });
                            setIsResetModalOpen(true);
                         }}
                         className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all shadow-sm bg-white"
                         title="Force Reset"
                       >
                         <KeyRound size={15} />
                       </button>
                       <button
                         onClick={() => setDeleteTargetUser(user)}
                         className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                         title="Revoke Access"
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

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Create User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">Security Access</h2>
                <p className="text-[12px] text-gray-400 mt-0.5">Invite a new member to the system</p>
              </div>
              <button 
                onClick={() => { setIsModalOpen(false); setEditUserId(null); }}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Full Name*</label>
                <input 
                  type="text" 
                  required
                  value={form.name}
                  onChange={e => setForm({...form, name: e.target.value})}
                  className="input" 
                  placeholder="Employee's official name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Email Address*</label>
                  <input 
                    type="email" 
                    required={!editUserId}
                    value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                    className="input" 
                    placeholder="name@company.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Initial Password*</label>
                  <input 
                    type="password" 
                    required
                    value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})}
                    className="input" 
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Access Role*</label>
                <select 
                  value={form.role}
                  onChange={e => setForm({...form, role: e.target.value})}
                  className="input"
                >
                  <option value="USER">User (Standard Access)</option>
                  <option value="ADMIN">Administrator (Full Control)</option>
                  <option value="EMPLOYEE">Employee (Self-View Only)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Link to Employee Record (Optional)</label>
                <select 
                  value={form.employee_id}
                  onChange={e => setForm({...form, employee_id: e.target.value})}
                  className="input"
                >
                  <option value="">No link (Independent User)</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name || emp.employee_code} ({emp.employee_code})</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => { setIsModalOpen(false); setEditUserId(null); }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="btn-primary flex-[2]"
                >
                  {isSaving ? <Loader2 className="animate-spin w-5 h-5" /> : <Shield size={18} />}
                  {editUserId ? 'Save Changes' : 'Authorize User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="title-text text-[18px]">Force Reset</h2>
                <p className="text-[12px] text-gray-400 mt-0.5">Issue new security credentials</p>
              </div>
              <button 
                onClick={() => setIsResetModalOpen(false)}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">New Password*</label>
                <input 
                  type="password" 
                  required
                  autoFocus
                  value={resetForm.new_password}
                  onChange={e => setResetForm({...resetForm, new_password: e.target.value})}
                  className="input" 
                  placeholder="Enter new complex password"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsResetModalOpen(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="btn-primary flex-[1.5]"
                >
                   {isSaving ? <Loader2 className="animate-spin w-5 h-5" /> : 'Confirm Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={!!deleteTargetUser}
        title="Delete User"
        message={`This will permanently delete ${deleteTargetUser?.username || 'this user'} and their linked employee record.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteTargetUser(null)}
      />
    </div>
  );
};

export default UserManagement;
