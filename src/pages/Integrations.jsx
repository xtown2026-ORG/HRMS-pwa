import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Database,
  Loader2,
  RefreshCw,
  Shield,
  TestTube2,
  User,
  Building2,
  Briefcase,
  Layers,
  Clock,
} from 'lucide-react';
import api, { integrationsApi } from '../services/attendance.api';
import { toast } from 'react-hot-toast';
import { getStoredUser, setStoredUser } from '../utils/storage';
import ConfirmationModal from '../components/ConfirmationModal';

const DB_TYPES = [
  { value: 'MYSQL', label: 'MySQL' },
  { value: 'MSSQL', label: 'MSSQL' },
  { value: 'POSTGRESQL', label: 'PostgreSQL' },
];

const emptyIntegrationForm = {
  db_type: 'MYSQL',
  host: '',
  port: '3306',
  database_name: '',
  username: '',
  password: '',
  fallback_to_system: true,
  is_enabled: true,
};

const Integrations = () => {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [integrationLoading, setIntegrationLoading] = useState(false);
  const [integrationSaving, setIntegrationSaving] = useState(false);
  const [integrationTesting, setIntegrationTesting] = useState(false);
  const [integrationData, setIntegrationData] = useState(null);
  const [integrationForm, setIntegrationForm] = useState(emptyIntegrationForm);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const fileInputRef = useRef(null);
  const user = getStoredUser();
  const role = String(user?.role || '').toUpperCase();
  const isSuperAdmin = role === 'SUPERADMIN';
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/users/profile');
      if (res.data.success) {
        setProfile(res.data.data);
      }
    } catch {
      toast.error('Failed to load profile data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCompanyOptions = async () => {
    if (!isSuperAdmin) return;
    try {
      const res = await api.get('/superadmin/companies');
      setCompanyOptions(res.data?.data || []);
      const defaultCompanyId = res.data?.data?.[0]?.id ? String(res.data.data[0].id) : '';
      setSelectedCompanyId((prev) => prev || defaultCompanyId);
    } catch {
      toast.error('Failed to load companies');
    }
  };

  const loadIntegration = async (companyIdParam) => {
    if (isSuperAdmin && !companyIdParam) return;

    setIntegrationLoading(true);
    try {
      const params = isSuperAdmin && companyIdParam ? { company_id: companyIdParam } : {};
      const res = await integrationsApi.get(params);
      const data = res.data?.data || {};
      setIntegrationData(data);

      if (data.integration) {
        setIntegrationForm({
          db_type: data.integration.db_type || 'MYSQL',
          host: data.integration.host || '',
          port: String(data.integration.port || '3306'),
          database_name: data.integration.database_name || '',
          username: data.integration.username || '',
          password: '',
          fallback_to_system: Boolean(data.integration.fallback_to_system),
          is_enabled: Boolean(data.integration.is_enabled),
        });
      } else {
        setIntegrationForm(emptyIntegrationForm);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load integration settings');
    } finally {
      setIntegrationLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    loadCompanyOptions();
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin) {
      if (selectedCompanyId) loadIntegration(selectedCompanyId);
    } else {
      loadIntegration();
    }
  }, [isSuperAdmin, selectedCompanyId]);

  const handlePhotoClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    const formData = new FormData();
    formData.append('photo', file);

    setIsUploading(true);
    try {
      const res = await api.patch('/users/profile/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        toast.success('Profile photo updated');
        const updatedImageUrl = res.data.profile_image;
        setProfile((prev) => ({ ...prev, profile_image: updatedImageUrl }));
        const storedUser = getStoredUser();
        setStoredUser({ ...storedUser, profile_image: updatedImageUrl });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    } finally {
      setIsUploading(false);
    }
  };

  const handleChange = (field, value) => {
    setIntegrationForm((prev) => ({ ...prev, [field]: value }));
  };

  const currentCompanyLabel = useMemo(() => {
    if (isSuperAdmin) {
      const company = companyOptions.find((item) => String(item.id) === String(selectedCompanyId));
      return company?.name || 'Select a company';
    }
    return profile?.company_name || user?.company_name || 'Company';
  }, [isSuperAdmin, companyOptions, selectedCompanyId, profile, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIntegrationSaving(true);
    try {
      const payload = {
        ...integrationForm,
        company_id: isSuperAdmin ? selectedCompanyId : undefined,
      };
      const res = await integrationsApi.save(payload, isSuperAdmin && selectedCompanyId ? { company_id: selectedCompanyId } : {});
      toast.success(res.data?.message || 'Integration saved');
      await loadIntegration(isSuperAdmin ? selectedCompanyId : undefined);
      window.dispatchEvent(new Event('integrationchange'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save integration');
    } finally {
      setIntegrationSaving(false);
    }
  };

  const handleTest = async () => {
    setIntegrationTesting(true);
    try {
      const payload = {
        ...integrationForm,
        company_id: isSuperAdmin ? selectedCompanyId : undefined,
      };
      const res = await integrationsApi.test(payload, isSuperAdmin && selectedCompanyId ? { company_id: selectedCompanyId } : {});
      if (res.data?.success) toast.success(res.data?.message || 'Connection successful');
      else toast.error(res.data?.message || 'Connection failed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Connection test failed');
    } finally {
      setIntegrationTesting(false);
    }
  };

  const handleReset = () => {
    if (!isSuperAdmin) return;
    if (!selectedCompanyId) {
      toast.error('Select a company first');
      return;
    }
    setResetModalOpen(true);
  };

  const confirmReset = async () => {
    try {
      const res = await integrationsApi.reset({ company_id: selectedCompanyId });
      toast.success(res.data?.message || 'Integration reset');
      setIntegrationForm(emptyIntegrationForm);
      setIntegrationData(null);
      window.dispatchEvent(new Event('integrationchange'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset integration');
    } finally {
      setResetModalOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="animate-spin text-[#f59e0b] w-10 h-10" />
        <p className="text-gray-400 font-medium">Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="layout-wrapper page-stack animate-in fade-in duration-500">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="title-text">Database Integrations</h1>
          <p className="text-gray-400 text-sm mt-1">Optional external database setup with secure fallback.</p>
        </div>
        <p className="text-xs font-semibold text-gray-500">Company: {currentCompanyLabel}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card-3d bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="title-text flex items-center gap-3 text-[22px]">
                <Database className="h-6 w-6 text-[rgb(var(--color-primary))]" />
                External Database
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Configure MySQL, MSSQL, or PostgreSQL. If the external DB is down, the system DB stays active.
              </p>
            </div>

            {isSuperAdmin && (
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="h-11 rounded-2xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 outline-none"
              >
                <option value="">Select company</option>
                {companyOptions.map((company) => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
            )}
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Database Type">
                <select value={integrationForm.db_type} onChange={(e) => handleChange('db_type', e.target.value)} className="input">
                  {DB_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
              </Field>
              <Field label="Host">
                <input type="text" value={integrationForm.host} onChange={(e) => handleChange('host', e.target.value)} className="input" placeholder="192.168.1.150" />
              </Field>
              <Field label="Port">
                <input type="number" value={integrationForm.port} onChange={(e) => handleChange('port', e.target.value)} className="input" placeholder="3306" />
              </Field>
              <Field label="Database Name">
                <input type="text" value={integrationForm.database_name} onChange={(e) => handleChange('database_name', e.target.value)} className="input" placeholder="hrms_db" />
              </Field>
              <Field label="Username">
                <input type="text" value={integrationForm.username} onChange={(e) => handleChange('username', e.target.value)} className="input" placeholder="db_user" />
              </Field>
              <Field label="Password">
                <input
                  type="password"
                  value={integrationForm.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  className="input"
                  placeholder={integrationData?.integration?.password_set ? 'Leave blank to keep current password' : 'Enter database password'}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ToggleField
                label="Fallback to system DB"
                checked={Boolean(integrationForm.fallback_to_system)}
                onChange={(value) => handleChange('fallback_to_system', value)}
                helperText="If the external DB fails, the app will continue using the managed company database."
              />
              <ToggleField
                label="Enable integration"
                checked={Boolean(integrationForm.is_enabled)}
                onChange={(value) => handleChange('is_enabled', value)}
                helperText="Keep the integration active for runtime use."
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={handleTest} disabled={integrationTesting || integrationSaving || (!selectedCompanyId && isSuperAdmin)} className="btn-secondary flex-1">
                {integrationTesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube2 className="h-4 w-4" />}
                Test Connection
              </button>
              <button type="submit" disabled={integrationSaving || integrationTesting || (isSuperAdmin && !selectedCompanyId)} className="btn-primary flex-1">
                {integrationSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                Save Integration
              </button>
              {isSuperAdmin && (
                <button type="button" onClick={handleReset} disabled={!selectedCompanyId} className="btn-secondary flex-1">
                  <RefreshCw className="h-4 w-4" />
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="card-3d bg-white p-6">
            <h3 className="title-text text-[18px]">Connection Status</h3>
            <div className="mt-4 space-y-3 text-sm">
              <StatusRow label="Resolved Source" value={integrationData?.resolved?.source || 'system'} />
              <StatusRow label="Fallback Used" value={integrationData?.resolved?.fallbackUsed ? 'Yes' : 'No'} />
              <StatusRow label="Last Test" value={integrationData?.integration?.last_test_status || 'pending'} />
              <StatusRow label="Message" value={integrationData?.integration?.last_test_message || integrationData?.resolved?.reason || 'No integration configured'} />
            </div>
          </div>

          <div className="card-3d bg-white p-6">
            <h3 className="title-text text-[18px]">Security Notes</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>Credentials are encrypted before storage.</li>
              <li>Passwords are never shown back in the UI.</li>
              <li>System DB fallback keeps the app stable when the external DB is offline.</li>
            </ul>
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={resetModalOpen}
        title="Reset Integration"
        message="Are you sure you want to reset this company's integration? All connection settings will be cleared."
        onConfirm={confirmReset}
        onCancel={() => setResetModalOpen(false)}
        confirmText="Reset"
        type="danger"
      />
    </div>
  );
};

const Field = ({ label, children }) => (
  <label className="space-y-1.5 block">
    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
    {children}
  </label>
);

const ToggleField = ({ label, checked, onChange, helperText }) => (
  <label className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex items-start gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-1 h-4 w-4 rounded border-gray-300 text-[rgb(var(--color-primary))] focus:ring-[rgba(var(--color-primary),0.2)]"
    />
    <div>
      <p className="text-sm font-bold text-gray-800">{label}</p>
      <p className="mt-1 text-xs text-gray-500 leading-relaxed">{helperText}</p>
    </div>
  </label>
);

const StatusRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
    <span className="text-sm font-medium text-gray-500">{label}</span>
    <span className="text-sm font-semibold text-gray-900 break-all text-right">{String(value)}</span>
  </div>
);

export default Integrations;
