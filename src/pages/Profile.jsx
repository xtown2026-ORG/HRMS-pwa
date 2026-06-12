import React, { useState, useEffect } from 'react';
import { Shield, LogOut, Loader2, Edit2, Check, X, Lock, Camera } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import Card from '../components/Card';
import Loader from '../components/Loader';
import { clearStoredAuth, getStoredToken, getStoredUser, setStorageItem } from '../utils/storage';

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fetchProfile = async () => {
    try {
      const [profRes, unitsRes] = await Promise.all([
         api.get('/users/profile').catch(() => null),
         api.get('/units').catch(() => null)
      ]);

      if (profRes?.data?.data) {
         const data = profRes.data.data;
         const profileObj = {
           name: data.name || (data.employeeInfo?.name ? `${data.employeeInfo.name} ${data.employeeInfo.surname || ''}`.trim() : 'Unknown User'),
           email: data.email || data.username || 'N/A',
           displayId: data.employeeInfo?.employee_code || (data.role === 'USER' ? `EMP-${String(data.id).padStart(3, '0')}` : `ADM-${String(data.id).padStart(3, '0')}`),
           id: data.id,
           role: data.role === 'USER' ? 'Employee' : data.role,
           unit: data.employeeInfo?.unit?.unit_name || (data.role === 'ADMIN' ? 'All Units' : (data.role === 'SUPERADMIN' ? 'System Developer' : 'Unassigned')),
           phone: data.employeeInfo?.phone || data.phone || '',
           location: 'Default Location',
           profile_image: data.profile_image || data.employeeInfo?.profile_image || ''
         };
         setProfile(profileObj);
         if (data.is_first_login) {
           setIsResetModalOpen(true);
         }
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error("Profile load fail", error);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    setIsUploading(true);
    try {
      const res = await api.patch('/users/profile/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        toast.success("Profile image updated!");
        fetchProfile();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!profile?.id) {
      return toast.error('Profile is unavailable.');
    }

    if (!newPassword || newPassword.length < 6) {
      return toast.error("Password must be at least 6 characters long");
    }

    setIsResetting(true);
    try {
      await api.post(`/users/${profile.id}/reset-password`, 
        { new_password: newPassword }
      );
      toast.success("Password updated successfully!");
      setIsResetModalOpen(false);
      setNewPassword('');
    } catch (error) {
      toast.error("Failed to reset password: " + (error.response?.data?.message || error.message));
    } finally {
      setIsResetting(false);
    }
  };

  if (isLoading) {
     return <Loader />;
  }

  if (!profile) {
    return (
      <Card title="Profile">
        <div className="py-10 text-center text-sm text-[rgb(var(--color-muted))]">
          Profile data is unavailable right now.
        </div>
      </Card>
    );
  }

  return (
    <div className="layout-wrapper page-stack animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6">
        </div>

        <div className="flex flex-col items-center">
          <div className="relative group cursor-pointer">
            <input 
              type="file" 
              accept="image/*" 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
              onChange={handleImageUpload} 
              disabled={isUploading}
            />
            <div 
              className="w-28 h-28 text-white rounded-[40px] flex items-center justify-center text-4xl font-black shadow-2xl uppercase transform transition-transform group-hover:scale-105 overflow-hidden relative"
              style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)), rgb(var(--color-primary-hover)))', boxShadow: '0 25px 50px -12px rgba(var(--color-primary), 0.3)' }}
            >
              {isUploading ? (
                <Loader2 size={32} className="animate-spin text-white" />
              ) : profile?.profile_image ? (
                <img 
                  src={profile.profile_image.startsWith('http') ? profile.profile_image : profile.profile_image.startsWith('/') ? profile.profile_image : `/${profile.profile_image}`} 
                  alt="profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                profile?.name?.charAt(0) || 'U'
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Camera size={28} className="text-white" />
              </div>
            </div>
            <div 
              className="absolute -bottom-2 -right-2 p-3 bg-white rounded-2xl shadow-xl border border-gray-100 z-20 pointer-events-none"
              style={{ color: 'rgb(var(--color-primary))' }}
            >
              <Shield size={20} />
            </div>
          </div>
          
          <div className="mt-8 text-center w-full max-w-sm">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">{profile?.name || 'Unknown User'}</h2>
            <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mt-2 bg-gray-100 px-4 py-1 rounded-full inline-block">{profile?.role || 'Staff'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Card title="Personal Information">
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">Username / Email</span>
              <span className="text-sm font-bold text-gray-800">{profile?.email || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">Phone Number</span>
              <span className="text-sm font-bold text-gray-800">{profile.phone || 'Not provided'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">
                {profile.role === 'ADMIN' || profile.role === 'SUPERADMIN' ? 'Admin ID' : 'Employee ID'}
              </span>
              <span className="text-sm font-bold text-gray-800">
                {profile?.displayId || 'N/A'}
              </span>
            </div>
          </div>
        </Card>

        <Card title="Job Profile">
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">Role</span>
              <span className="text-sm font-bold text-gray-800 uppercase tracking-tighter">{profile?.role || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">Branch</span>
              <span className="text-sm font-bold text-gray-800">{profile?.unit || 'N/A'}</span>
            </div>
          </div>
        </Card>

        <Card title="Security">
          <div className="py-2">
            <button 
              onClick={() => setIsResetModalOpen(true)}
              className="w-full flex items-center justify-between py-2 group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-50 text-red-600 rounded-lg group-hover:bg-red-100 transition-colors">
                  <Lock size={18} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-gray-700">Password Security</p>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Regularly update your password</p>
                </div>
              </div>
              <div 
                className="px-4 py-2 bg-gray-50 font-black rounded-xl text-xs uppercase transition-all"
                style={{ color: 'rgb(var(--color-primary))' }}
              >
                Reset Password
              </div>
            </button>
          </div>
        </Card>

        <button 
          onClick={() => {
            clearStoredAuth();
            window.location.href = '/login';
          }}
          className="w-full flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 font-black rounded-2xl hover:bg-red-100 transition-all active:scale-[0.98] uppercase tracking-widest text-sm"
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </div>

      {/* Reset Password Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center shrink-0">
                  <Lock size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900 tracking-tight">Change Password</h3>
                  <p className="text-sm font-bold text-gray-500 mt-1">Set a new secure password</p>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <input 
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-14 px-6 rounded-2xl bg-gray-50 border-none focus:ring-4 focus:ring-primary/10 font-bold text-gray-900 outline-none"
                  placeholder="New Password"
                />
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">At least 6 characters</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setIsResetModalOpen(false);
                    setNewPassword('');
                  }}
                  className="flex-1 py-4 bg-gray-50 text-gray-400 hover:text-gray-600 font-black rounded-2xl transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleResetPassword}
                  disabled={isResetting || !newPassword}
                  className="flex-1 py-4 text-white font-black rounded-2xl transition-all shadow-lg disabled:opacity-50 active:scale-95"
                  style={{ backgroundColor: 'rgb(var(--color-primary))', boxShadow: '0 10px 15px -3px rgba(var(--color-primary), 0.2)' }}
                >
                  {isResetting ? <Loader2 className="animate-spin mx-auto" size={20} /> : "Update"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
