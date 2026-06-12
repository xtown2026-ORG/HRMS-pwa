import React from \"react\";
import { useQuery } from \"@tanstack/react-query\";
import api from \"../../services/api\";

const HrmsDashboard = () => {
  const { data, isLoading } = useQuery({
    queryKey: [\"hrms-dashboard\"],
    queryFn: async () => (await api.get(\"/hrms/dashboard/overview\")).data.data,
  });

  if (isLoading) return <p>Loading dashboard...</p>;

  const counts = data?.counts || {};

  return (
    <div className=\"page\">
      <h1 className=\"page-title\">HRMS Dashboard</h1>
      <div className=\"grid grid-cols-2 md:grid-cols-4 gap-3\">
        {Object.entries(counts).map(([key, value]) => (
          <div key={key} className=\"card p-3 shadow-sm\">
            <p className=\"text-sm text-gray-500 uppercase\">{key}</p>
            <p className=\"text-2xl font-semibold\">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HrmsDashboard;
