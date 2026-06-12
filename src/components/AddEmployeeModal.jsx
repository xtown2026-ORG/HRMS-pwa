import React, { useState, useEffect, useRef } from 'react';
import { X, User, Briefcase, Building, Phone, Hash, Clock, Heart, Users, AlertCircle, Camera, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import api from '../services/api';
import { employeesApi } from '../services/attendance.api';
import { toTitleCase } from '../utils/formatters';

const PHONE_REGEX = /^[0-9]{10}$/;

const AddEmployeeModal = ({ isOpen, onClose, masterData, onSuccess, editMode = false, employeeData = null }) => {
  const initialFormState = {
    name: '',
    surname: '',
    employee_code: '',
    user_code: '',
    phone: '',
    emergency_contact: '',
    unit_id: '',
    department_id: '',
    designation_id: '',
    shift_type_id: '',
    blood_group: '',
    salary: '',
    dob: '',
    joining_date: new Date().toISOString().split('T')[0],
    is_active: true,
  };

  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const updateFormData = (patch) => setFormData((prev) => ({ ...prev, ...patch }));

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    updateFormData({ [name]: value });
    // Clear field-level error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  useEffect(() => {
    const fetchNextCode = async () => {
      try {
        const res = await employeesApi.getNextCode();
        if (res?.data?.success) updateFormData({ employee_code: res.data.nextCode });
      } catch (err) {
        console.error('Failed to fetch next employee code', err);
      }
    };

    if (editMode && employeeData) {
      setFormData({
        name: employeeData.name || '',
        surname: employeeData.surname || '',
        employee_code: employeeData.employee_code || '',
        user_code: employeeData.user_code || '',
        phone: employeeData.phone || '',
        emergency_contact: employeeData.emergency_contact || '',
        unit_id: employeeData.unit_id || '',
        department_id: employeeData.department_id || '',
        designation_id: employeeData.designation_id || '',
        shift_type_id: employeeData.shift_type_id || '',
        blood_group: employeeData.blood_group || '',
        salary: employeeData.salary || '',
        dob: employeeData.dob || '',
        joining_date: employeeData.joining_date || '',
        is_active: employeeData.is_active ?? true,
      });
      setPhotoPreview(employeeData.profile_image || '');
    } else {
      setFormData(initialFormState);
      setErrors({});
      setGlobalError('');
      setPhotoPreview('');
      setSelectedFile(null);
      if (isOpen && !editMode) fetchNextCode();
    }
  }, [editMode, employeeData, isOpen]);

  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // Get data sources from masterData prop
  const _departmentsSource = masterData.departments || [];
  const _designationsSource = masterData.designations || [];

  let filteredDepartments = _departmentsSource.filter(
    (d) => !formData.unit_id || String(d.unit_id ?? d.unitId ?? d.unit_ID ?? '').trim() === String(formData.unit_id).trim()
  );

  // If filtering results in 0 departments but we have data, fallback to show all to avoid blocking the user
  if (filteredDepartments.length === 0 && _departmentsSource.length > 0) {
    filteredDepartments = _departmentsSource;
  }

  let filteredDesignations = _designationsSource.filter((d) => {
    // If a department is selected, filter by it.
    if (formData.department_id) {
      return String(d.department_id ?? d.departmentId).trim() === String(formData.department_id).trim();
    }
    // If no department is selected, show everything as a fallback
    return true;
  });

  // Final fallback: If filtering resulted in 0 items but we HAVE designations, just show all of them
  if (filteredDesignations.length === 0 && _designationsSource.length > 0) {
    filteredDesignations = _designationsSource;
  }

  // Debugging (Remove after fix is confirmed)
  useEffect(() => {
    if (isOpen) {
      console.log('Modal Data State:', {
        units: masterData.units?.length,
        departments: _departmentsSource.length,
        designations: _designationsSource.length,
        filteredDesignations: filteredDesignations.length,
        selectedDept: formData.department_id
      });
    }
  }, [isOpen, formData.department_id, masterData]);
  const validate = () => {
    const newErrors = {};
      if (!formData.name.trim()) newErrors.name = 'Full name is required';
      if (!formData.user_code.trim()) newErrors.user_code = 'User code is required';
      if (!formData.unit_id) newErrors.unit_id = 'Branch is required';
    if (!formData.department_id) newErrors.department_id = 'Department is required';
    if (!formData.designation_id) newErrors.designation_id = 'Designation is required';
    if (!formData.shift_type_id) newErrors.shift_type_id = 'Shift Type is required';
    if (!formData.joining_date) newErrors.joining_date = 'Joining Date is required';

    if (formData.salary && isNaN(formData.salary)) {
      newErrors.salary = 'Salary must be a number';
    }

    if (!formData.phone) {
      newErrors.phone = 'Phone number is required';
    } else if (!PHONE_REGEX.test(formData.phone)) {
      newErrors.phone = 'Phone must be exactly 10 digits';
    }

    if (formData.emergency_contact && !PHONE_REGEX.test(formData.emergency_contact)) {
      newErrors.emergency_contact = 'Emergency contact must be exactly 10 digits';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      
      // Force Alert for Phone as requested
      if (validationErrors.phone) {
        alert("Phone must be 10 digits");
      } else if (validationErrors.emergency_contact) {
        alert("Emergency contact must be 10 digits");
      }
      return;
    }

    setIsLoading(true);
    try {
      const formDataToSend = new FormData();
      
      // Basic Fields
      formDataToSend.append('name', toTitleCase(formData.name.trim()));
      formDataToSend.append('surname', formData.surname?.trim() || '');
      formDataToSend.append('employee_code', formData.employee_code);
      formDataToSend.append('user_code', formData.user_code);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('emergency_contact', formData.emergency_contact || '');
      formDataToSend.append('unit_id', formData.unit_id);
      formDataToSend.append('department_id', formData.department_id);
      formDataToSend.append('designation_id', formData.designation_id);
      formDataToSend.append('shift_type_id', formData.shift_type_id);
      formDataToSend.append('blood_group', formData.blood_group || '');
      formDataToSend.append('salary', formData.salary ? parseFloat(formData.salary) : 0);
      formDataToSend.append('dob', formData.dob || '');
      formDataToSend.append('joining_date', formData.joining_date || '');
      formDataToSend.append('status', formData.is_active ? 'ACTIVE' : 'INACTIVE');

      // Photo
      if (selectedFile) {
        formDataToSend.append('photo', selectedFile);
      }

      if (editMode && employeeData) {
        console.log('[EditEmployee] updating', { id: employeeData.id });
        await employeesApi.update(employeeData.id, formDataToSend);
      } else {
        await employeesApi.create(formDataToSend);
      }
      onSuccess();
      onClose();
    } catch (err) {
      // Log full server response for debugging (status, body)
      console.error('[EditEmployee] update failed', err?.response?.status, err?.response?.data || err.message || err);
      const serverMsg = err.response?.data?.message || err.response?.data || err.message || 'Something went wrong. Please try again.';
      setGlobalError(serverMsg);
      // If 404, surface an alert pointing to authorization/company mismatch possibility
      if (err?.response?.status === 404) {
        alert(`Update failed: ${serverMsg}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const fieldCls = (name) =>
    `input ${errors[name] ? 'border-red-400' : ''}`;

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    if (photoPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }

    const nextPreview = URL.createObjectURL(file);
    setPhotoPreview(nextPreview);
    setSelectedFile(file);
  };

  const modal = (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] w-full max-w-2xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="title-text text-[18px]">
              {editMode ? 'Edit Employee' : 'Register Employee'}
            </h2>
            <p className="text-[12px] text-gray-400">Enter employee information</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {globalError && (
            <div className="mb-5 flex items-start gap-3 rounded-[12px] border border-red-200 bg-red-50 p-4 text-[13px] text-red-600">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              {globalError}
            </div>
          )}

          <div className="profile-upload mb-5 flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={handlePhotoClick}
              className="profile-circle flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-slate-100 text-slate-400 shadow-sm transition hover:border-[rgb(var(--color-primary))] hover:text-[rgb(var(--color-primary))]"
              aria-label="Upload employee photo"
            >
              {photoPreview ? (
                <img src={photoPreview} alt="Employee preview" className="h-full w-full object-cover" />
              ) : (
                <Camera className="h-7 w-7" />
              )}
            </button>
            <button
              type="button"
              onClick={handlePhotoClick}
              className="mt-2 text-[11px] font-semibold text-[rgb(var(--color-primary))]"
            >
              Upload Photo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          <form id="employee-form" onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-2 gap-4">

              {/* Employee Code */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Employee Code</label>
                <input
                  type="text"
                  value={formData.employee_code || `XT-${new Date().getFullYear().toString().slice(-2)}-001`}
                  readOnly
                  className="input bg-gray-50 font-bold cursor-not-allowed"
                />
              </div>

              {/* User Code */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">User Code (Biometric ID) *</label>
                <input
                  name="user_code"
                  type="text"
                  value={formData.user_code}
                  onChange={handleInputChange}
                  className={fieldCls('user_code')}
                  placeholder="Enter device user code"
                />
                {errors.user_code && <p className="mt-1 text-[12px] text-red-500">{errors.user_code}</p>}
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Full Name*</label>
                <input
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  onBlur={(e) => updateFormData({ name: toTitleCase(e.target.value) })}
                  className={fieldCls('name')}
                  placeholder="e.g. Rahul Verma"
                />
                {errors.name && <p className="mt-1 text-[12px] text-red-500">{errors.name}</p>}
              </div>

              {/* Surname */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Surname</label>
                <input
                  name="surname"
                  type="text"
                  value={formData.surname}
                  onChange={handleInputChange}
                  onBlur={(e) => updateFormData({ surname: toTitleCase(e.target.value) })}
                  className={fieldCls('surname')}
                  placeholder="e.g. Singh"
                />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Phone Number*</label>
                <input
                  name="phone"
                  type="text"
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '');
                    updateFormData({ phone: v });
                    if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                  }}
                  className={fieldCls('phone')}
                  placeholder="10-digit number"
                />
                {errors.phone && <p className="mt-1 text-[12px] text-red-500">{errors.phone}</p>}
              </div>

              {/* Emergency Contact */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Emergency Contact</label>
                <input
                  name="emergency_contact"
                  type="text"
                  maxLength={10}
                  value={formData.emergency_contact}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '');
                    updateFormData({ emergency_contact: v });
                    if (errors.emergency_contact) setErrors((p) => ({ ...p, emergency_contact: '' }));
                  }}
                  className={fieldCls('emergency_contact')}
                  placeholder="10-digit number"
                />
                {errors.emergency_contact && <p className="mt-1 text-[12px] text-red-500">{errors.emergency_contact}</p>}
              </div>

              {/* Branch */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Branch*</label>
                <select
                  name="unit_id"
                  value={formData.unit_id}
                  onChange={(e) => {
                    updateFormData({ unit_id: e.target.value, department_id: '', designation_id: '' });
                    if (errors.unit_id) setErrors((p) => ({ ...p, unit_id: '' }));
                  }}
                  className={fieldCls('unit_id')}
                >
                  <option value="">Select Branch</option>
                  {(masterData.units || []).map((u) => (
                    <option key={u.id} value={u.id}>{u.unit_name}</option>
                  ))}
                </select>
                {errors.unit_id && <p className="mt-1 text-[12px] text-red-500">{errors.unit_id}</p>}
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Department*</label>
                <select
                  name="department_id"
                  value={formData.department_id}
                  disabled={false}
                  onChange={(e) => {
                    updateFormData({ department_id: e.target.value, designation_id: '' });
                    if (errors.department_id) setErrors((p) => ({ ...p, department_id: '' }));
                  }}
                  className={fieldCls('department_id')}
                >
                  <option value="">Select Department</option>
                  {filteredDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {errors.department_id && <p className="mt-1 text-[12px] text-red-500">{errors.department_id}</p>}
              </div>

              {/* Designation */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Designation*</label>
                <select
                  name="designation_id"
                  value={formData.designation_id}
                  disabled={false}
                  onChange={(e) => {
                    updateFormData({ designation_id: e.target.value });
                    if (errors.designation_id) setErrors((p) => ({ ...p, designation_id: '' }));
                  }}
                  className={fieldCls('designation_id')}
                >
                  <option value="">Select Designation</option>
                  {filteredDesignations
                    .filter(d => d.name && !d.name.toLowerCase().includes('select'))
                    .map((d) => {
                      const id = d.id ?? d._id ?? d.designation_id ?? d.designationId ?? '';
                      const label = d.name ?? d.designation_name ?? d.title ?? d.designationName ?? id;
                      return (
                        <option key={id} value={id}>{label}</option>
                      );
                    })}
                </select>
                {errors.designation_id && <p className="mt-1 text-[12px] text-red-500">{errors.designation_id}</p>}
              </div>

              {/* Shift Type */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Shift Type*</label>
                <select
                  name="shift_type_id"
                  value={formData.shift_type_id}
                  onChange={(e) => {
                    updateFormData({ shift_type_id: e.target.value });
                    if (errors.shift_type_id) setErrors((p) => ({ ...p, shift_type_id: '' }));
                  }}
                  className={fieldCls('shift_type_id')}
                >
                  <option value="">Select Shift Type</option>
                  {(masterData.shiftTypes || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.start_time} – {s.end_time})
                    </option>
                  ))}
                </select>
                {errors.shift_type_id && <p className="mt-1 text-[12px] text-red-500">{errors.shift_type_id}</p>}
              </div>

              {/* Blood Group */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Blood Group</label>
                <select
                  name="blood_group"
                  value={formData.blood_group}
                  onChange={handleInputChange}
                  className="input"
                >
                  <option value="">Select Group</option>
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {/* Salary */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Monthly Salary (₹)*</label>
                <input
                  name="salary"
                  type="number"
                  value={formData.salary}
                  onChange={handleInputChange}
                  className={fieldCls('salary')}
                  placeholder="e.g. 25000"
                />
                {errors.salary && <p className="mt-1 text-[12px] text-red-500">{errors.salary}</p>}
              </div>

              {/* Date of Birth */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Date of Birth</label>
                <input
                  name="dob"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.dob}
                  onChange={handleInputChange}
                  className="input"
                />
              </div>

              {/* Joining Date */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Joining Date*</label>
                <input
                  name="joining_date"
                  type="date"
                  value={formData.joining_date}
                  onChange={handleInputChange}
                  className={fieldCls('joining_date')}
                />
                {errors.joining_date && <p className="mt-1 text-[12px] text-red-500">{errors.joining_date}</p>}
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</label>
                <select 
                  value={formData.is_active ? 'true' : 'false'} 
                  onChange={(e) => updateFormData({ is_active: e.target.value === 'true' })}
                  className="input"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="employee-form"
            disabled={isLoading}
            className="btn-primary"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : null}
            {editMode ? 'Update' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};

export default AddEmployeeModal;
