import React from "react";
import { useMutation } from "@tanstack/react-query";
import api from '../../services/api';

const PayrollRuns = () => {
  const mutation = useMutation({
    mutationFn: (payload) => api.post("/payroll/runs", payload),
  });

  return (
    <div className="page">
      <h1 className="page-title">Payroll</h1>
      <button className="btn" onClick={() => mutation.mutate({ period_start: "2026-04-01", period_end: "2026-04-30" })}>
        Run April Payroll
      </button>
      {mutation.data && <pre className="mt-3 bg-gray-50 p-3 rounded">{JSON.stringify(mutation.data.data, null, 2)}</pre>}
    </div>
  );
};

export default PayrollRuns;
