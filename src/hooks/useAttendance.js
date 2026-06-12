import { useState, useCallback } from 'react';
import { attendanceApi } from '../services/attendance.api';

export const useAttendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAttendance = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    try {
      const response = await attendanceApi.getAttendance(params);
      const payload = response?.data;
      const list = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      setAttendance(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch attendance');
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const markAttendance = async (data) => {
    setLoading(true);
    setError(null);
    try {
      const response = await attendanceApi.markAttendance(data);
      return response?.data ?? null;
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to mark attendance';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  return {
    attendance,
    loading,
    error,
    fetchAttendance,
    markAttendance,
  };
};

export default useAttendance;
