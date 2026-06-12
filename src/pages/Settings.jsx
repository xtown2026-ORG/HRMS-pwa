import React, { useState, useEffect, useRef } from 'react';
import { User, Camera, Building2, Briefcase, Layers, Clock, Shield, Loader2, Edit2, Check, X } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import Card from '../components/Card';
import Loader from '../components/Loader';
import { clearStoredAuth, getStoredUser, setStorageItem, setStoredUser } from '../utils/storage';

const Settings = () => {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);
  const user = getStoredUser();

  const fetchProfile = async () => {
    try {
      const [profRes] = await Promise.all([
        api.get('/users/profile').catch(() => null),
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
          profile_image: data.profile_image,
        };
        setProfile(profileObj);
        setEditData(profileObj);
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

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const res = await api.patch('/users/profile/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        toast.success('Profile photo updated');
        const updatedImageUrl = res.data.profile_image;
        setProfile(prev => ({ ...prev, profile_image: updatedImageUrl }));
        const storedUser = getStoredUser();
        setStoredUser({ ...storedUser, profile_image: updatedImageUrl });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    }
  };

  const handleSave = async () => {
    if (!profile?.id) {
      toast.error('Profile is unavailable.');
      return;
    }

    setIsSaving(true);
    try {
      await api.put(`/users/${profile.id}`, {
        name: editData.name,
        phone: editData.phone
      });

      const storedUser = getStoredUser();
      if (storedUser) {
        setStorageItem('user', JSON.stringify({ ...storedUser, name: editData.name }));
      }

      await fetchProfile();
      setIsEditing(false);
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error("Failed to update profile: " + (error.response?.data?.message || error.message));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditData(profile || {});
    setIsEditing(false);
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
          {profile.role !== 'Employee' && (
            !isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="p-3 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-2xl transition-all"
              >
                <Edit2 size={20} />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleCancel}
                  className="p-3 bg-gray-50 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"
                >
                  <X size={20} />
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="p-3 bg-primary text-white hover:bg-primary-dark rounded-2xl transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} />}
                </button>
              </div>
            )
          )}
        </div>

        <div className="flex flex-col items-center">
          <div className="relative group">
            <div className="w-28 h-28 bg-gradient-to-br from-primary to-primary-dark text-white rounded-[40px] flex items-center justify-center text-4xl font-black shadow-2xl shadow-primary/30 uppercase transform transition-transform group-hover:scale-105 overflow-hidden">
              {profile?.profile_image ? (
                <img
                  src={profile.profile_image.startsWith('http') ? profile.profile_image : profile.profile_image.startsWith('/') ? profile.profile_image : `/${profile.profile_image}`}
                  alt="profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                editData.name?.charAt(0) || 'U'
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 p-3 bg-white rounded-2xl shadow-xl border border-gray-100 text-primary">
              <Shield size={20} />
            </div>
          </div>

          <div className="mt-8 text-center w-full max-w-sm">
            {isEditing ? (
              <div className="space-y-4">
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className="w-full h-12 px-6 rounded-2xl bg-gray-50 border-none focus:ring-2 focus:ring-primary/20 text-center font-black text-xl text-gray-900 outline-none"
                  placeholder="Full Name"
                />
                <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">{profile?.role || 'Staff'}</p>
              </div>
            ) : (
              <>
                <h2 className="text-3xl font-black text-gray-900 tracking-tight">{profile?.name || 'Unknown User'}</h2>
                <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mt-2 bg-gray-100 px-4 py-1 rounded-full inline-block">{profile?.role || 'Staff'}</p>
              </>
            )}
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
              {isEditing ? (
                <input
                  type="text"
                  value={editData.phone}
                  onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                  className="h-8 px-4 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-primary/20 text-right font-bold text-sm text-gray-800 outline-none"
                  placeholder="Add Phone"
                />
              ) : (
                <span className="text-sm font-bold text-gray-800">{profile?.phone || 'N/A'}</span>
              )}
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-medium text-gray-400">Display ID</span>
              <span className="text-sm font-bold text-gray-800">{profile?.displayId || 'N/A'}</span>
            </div>
          </div>
        </Card>

        <Card title="Employment Information">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
              <Building2 className="text-primary" />
              <div>
                <p className="text-[11px] uppercase tracking-widest text-gray-400">Company / Unit</p>
                <p className="font-bold text-gray-800">{profile?.unit || 'Unassigned'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
              <Briefcase className="text-primary" />
              <div>
                <p className="text-[11px] uppercase tracking-widest text-gray-400">Location</p>
                <p className="font-bold text-gray-800">{profile?.location || 'Default Location'}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
