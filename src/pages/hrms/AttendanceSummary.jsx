import React from "react";
import { useQuery } from "@tanstack/react-query";
import api from '../../services/api';

const AttendanceSummary = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["attendance-summary"],
    queryFn: async () => (await api.get("/attendance/summary", { params: { work_date: new Date().toISOString().slice(0,10) } })).data.data,
  });

  if (isLoading) return <p>Loading attendance...</p>;

  return (
    <div className="page">
      <h1 className="page-title">Attendance Summary</h1>
      <pre className="bg-gray-50 p-3 rounded border">{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
};

export default AttendanceSummary;
