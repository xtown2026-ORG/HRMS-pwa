import React, { useState, useEffect } from 'react';
import { Monitor, Plus, Search, Edit2, Trash2, Loader2, X, Check, Wifi, WifiOff } from 'lucide-react';
import { deviceApi } from '../services/attendance.api';
import { toast } from 'react-hot-toast';
import EmptyState from '../components/EmptyState';
import ConfirmationModal from '../components/ConfirmationModal';
import Pagination from '../components/Pagination';
import { getStoredUser } from '../utils/storage';

const ITEMS_PER_PAGE = 8;

const DeviceManagement = () => {
  const currentUser = getStoredUser();
  const companyId = currentUser?.company_id ? String(currentUser.company_id) : '';

  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [deviceModal, setDeviceModal] = useState({ isOpen: false, mode: 'add', record: null });

  // Form states
  const [deviceForm, setDeviceForm] = useState({
    name: '',
    ip_address: '',
    port: 4370,
    location: '',
    status: 'Active'
  });
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, id: null, name: '' });
  const [testingConnection, setTestingConnection] = useState(null);

  const openDeviceModal = () => {
    if (!companyId) {
      toast.error('Company context is missing for this account');
      return;
    }

    setDeviceModal({ isOpen: true, mode: 'add', record: null });
  };

  const fetchDevices = async () => {
    setIsLoading(true);
    try {
      const res = await deviceApi.getDevices();
      setDevices(res.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to load devices');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [companyId]);

  useEffect(() => {
    const handleIntegrationChange = () => {
      setDevices([]);
      fetchDevices();
    };

    window.addEventListener("integrationchange", handleIntegrationChange);
    return () => window.removeEventListener("integrationchange", handleIntegrationChange);
  }, [companyId]);

  const filteredDevices = devices.filter(device =>
    device.name.toLowerCase().includes(search.toLowerCase()) ||
    device.ip_address.toLowerCase().includes(search.toLowerCase()) ||
    device.location?.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedDevices = filteredDevices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleDeviceSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const payload = {
        name: deviceForm.name,
        ip_address: deviceForm.ip_address,
        port: deviceForm.port,
        location: deviceForm.location,
        status: deviceForm.status,
      };

      if (deviceModal.mode === 'add') {
        await deviceApi.createDevice(payload);
        toast.success('Device added successfully');
      } else {
        await deviceApi.updateDevice(deviceModal.record.id, payload);
        toast.success('Device updated successfully');
      }

      setDeviceModal({ isOpen: false, mode: 'add', record: null });
      setDeviceForm({
        name: '',
        ip_address: '',
        port: 4370,
        location: '',
        status: 'Active'
      });
      fetchDevices();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save device');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (device) => {
    setDeviceForm({
      name: device.name,
      ip_address: device.ip_address,
      port: device.port,
      location: device.location || '',
      status: device.status
    });
    setDeviceModal({ isOpen: true, mode: 'edit', record: device });
  };

  const handleDelete = async () => {
    try {
      await deviceApi.deleteDevice(confirmConfig.id);
      toast.success('Device deleted successfully');
      fetchDevices();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to delete device');
    } finally {
      setConfirmConfig({ isOpen: false, id: null, name: '' });
    }
  };

  const handleTestConnection = async (deviceId) => {
    setTestingConnection(deviceId);
    try {
      const res = await deviceApi.testConnection(deviceId);
      if (res.data.success) {
        toast.success('Connection successful');
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Connection test failed');
    } finally {
      setTestingConnection(null);
    }
  };

  const resetForm = () => {
    setDeviceForm({
      name: '',
      ip_address: '',
      port: 4370,
      location: '',
      status: 'Active'
    });
    setDeviceModal({ isOpen: false, mode: 'add', record: null });
  };

  return (
    <div className="layout-wrapper page-stack">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Monitor className="h-6 w-6 text-[rgb(var(--color-primary))]" />
            Device Management
          </h1>
          <p className="text-gray-600 mt-1">Manage biometric devices for attendance synchronization</p>
          <p className="mt-2 inline-flex items-center rounded-full border border-[rgba(var(--color-primary),0.15)] bg-[rgb(var(--color-primary-soft))] px-3 py-1 text-[11px] font-semibold text-[rgb(var(--color-primary))]">
            {currentUser?.company_name || currentUser?.company?.name || 'Company'}
          </p>
        </div>

        <button
          type="button"
          onClick={openDeviceModal}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Add Device
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search devices..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
          />
        </div>
      </div>

      <div className="overflow-hidden bg-white/80 backdrop-blur-md rounded-[24px] shadow-xl">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-24">
            <Loader2 className="h-10 w-10 animate-spin text-[rgb(var(--color-primary))]" />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Syncing Hardware Fleet...</p>
          </div>
        ) : filteredDevices.length === 0 ? (
          <EmptyState
            icon={Monitor}
            title={search ? "No devices found" : "No devices added yet"}
            description={search ? "Try adjusting your search terms" : "Add your first biometric device to get started"}
            action={
              !search ? (
                  <button
                    type="button"
                    onClick={openDeviceModal}
                    className="btn-primary"
                  >
                  <Plus className="h-4 w-4" />
                  Add Device
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 w-20 text-center">S.No</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Hardware Profile</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Network Address</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Deployment Site</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">Operational Status</th>
                  <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 text-right">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedDevices.map((device, index) => (
                  <tr 
                    key={device.id} 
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
                          <Monitor size={16} />
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-gray-800 group-hover:text-[rgb(var(--color-primary))] transition-colors leading-none">{device.name}</p>
                          <p className="text-[10px] text-gray-400 mt-1.5 uppercase tracking-[0.05em] font-bold">Model ID: {device.id.toString().substring(0,8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="text-[12px] font-black text-gray-700 tracking-tight">{device.ip_address}</span>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Port {device.port}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-[12px] font-bold text-gray-600">
                      {device.location || 'N/A'}
                    </td>
                    <td className="px-6 py-5">
                      <div className={`relative inline-flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        device.status === 'Active' 
                          ? 'bg-emerald-50 text-emerald-600 shadow-[0_2px_10px_rgba(16,185,129,0.1)]' 
                          : 'bg-slate-50 text-slate-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${device.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        {device.status}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleTestConnection(device.id)}
                          disabled={testingConnection === device.id}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white disabled:opacity-50"
                          title="Signal Integrity Test"
                        >
                          {testingConnection === device.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Wifi size={15} />
                          )}
                        </button>
                        <button
                          onClick={() => handleEdit(device)}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary-soft))] rounded-xl transition-all shadow-sm bg-white"
                          title="Configure Device"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => setConfirmConfig({ isOpen: true, id: device.id, name: device.name })}
                          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm bg-white"
                          title="Decommission Hardware"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="px-6 py-6 bg-gray-50/30 border-t border-gray-100">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredDevices.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        )}
      </div>

      {/* Device Modal */}
      {deviceModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                {deviceModal.mode === 'add' ? 'Add Device' : 'Edit Device'}
              </h3>
                  <button
                  type="button"
                  onClick={resetForm}
                  className="text-gray-400 hover:text-[rgb(var(--color-primary))]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

            <form onSubmit={handleDeviceSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Device Name *
                </label>
                  <input
                    type="text"
                    required
                    value={deviceForm.name}
                    onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
                    placeholder="e.g., Main Office Device"
                  />
                </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    IP Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={deviceForm.ip_address}
                    onChange={(e) => setDeviceForm({ ...deviceForm, ip_address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
                    placeholder="192.168.1.100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Port
                  </label>
                  <input
                    type="number"
                    value={Number.isFinite(deviceForm.port) ? deviceForm.port : ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const nextPort = raw === '' ? '' : Number.parseInt(raw, 10);
                      setDeviceForm({ ...deviceForm, port: Number.isFinite(nextPort) ? nextPort : '' });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
                    placeholder="4370"
                  />
                </div>
              </div>



              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                  <input
                    type="text"
                    value={deviceForm.location}
                    onChange={(e) => setDeviceForm({ ...deviceForm, location: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
                    placeholder="e.g., Main Entrance"
                  />
                </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={deviceForm.status}
                  onChange={(e) => setDeviceForm({ ...deviceForm, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.35)]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {deviceModal.mode === 'add' ? 'Add Device' : 'Update Device'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmConfig.isOpen}
        title="Delete Device"
        message={`Are you sure you want to delete "${confirmConfig.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmConfig({ isOpen: false, id: null, name: '' })}
      />
    </div>
  );
};

export default DeviceManagement;
