import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from '../../services/api';

const LeaveBalance = () => {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["leave-balance"], queryFn: async () => (await api.get("/leaves/balance")).data.data });

  const applyMutation = useMutation({
    mutationFn: (payload) => api.post("/leaves/apply", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leave-balance"] })
  });

  return (
    <div className="page">
      <h1 className="page-title">Leave Balance</h1>
      <ul className="space-y-2">
        {data?.map((item) => (
          <li key={item.id} className="card p-3 shadow-sm flex justify-between">
            <span>{item.leaveType?.name}</span>
            <span className="font-semibold">{item.balance}</span>
          </li>
        ))}
      </ul>
      <button className="btn mt-4" onClick={() => applyMutation.mutate({ leave_type_id: data?.[0]?.leave_type_id, days: 1, from_date: new Date(), to_date: new Date() })}>Apply 1 day</button>
    </div>
  );
};

export default LeaveBalance;
