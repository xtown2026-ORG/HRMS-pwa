import React from "react";
import { Edit, Eye, Power } from "lucide-react";

const statusStyles = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-600",
  PROBATION: "bg-amber-100 text-amber-700",
  RESIGNED: "bg-red-100 text-red-700",
};

const EmployeeCard = ({ employee = {}, onView, onEdit, onDeactivate }) => {
  const safe = employee && typeof employee === "object" ? employee : {};
  const statusKey = String(safe.status || "").toUpperCase();
  const badgeCls = statusStyles[statusKey] || "bg-gray-100 text-gray-600";
  const displayName = safe.name || safe.full_name || safe.username || "User";
  const imgSrc =
    safe.profile_image ||
    `https://ui-avatars.com/api/?background=random&name=${encodeURIComponent(displayName)}`;

  return (
    <div className="group rounded-xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <img
          src={imgSrc}
          alt={displayName}
          className="h-14 w-14 rounded-full object-cover border border-gray-100"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{displayName}</p>
          <p className="text-sm text-gray-500 truncate">{safe.designation || "—"}</p>
          <p className="text-xs text-gray-400 truncate">{safe.department || safe.department_name || ""}</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${badgeCls}`}>
          {safe.status || "Unknown"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
        <div>
          <p className="text-xs text-gray-400">Joining Date</p>
          <p>{safe.joining_date || safe.doj || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Email</p>
          <p className="truncate">{safe.email || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Phone</p>
          <p>{safe.phone || safe.mobile || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Department</p>
          <p className="truncate">{safe.department || safe.department_name || "—"}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button onClick={() => onView?.(safe)} className="btn-tertiary flex items-center gap-2">
          <Eye size={16} /> View
        </button>
        <button onClick={() => onEdit?.(safe)} className="btn-secondary flex items-center gap-2">
          <Edit size={16} /> Edit
        </button>
        {statusKey === "ACTIVE" && (
          <button onClick={() => onDeactivate?.(safe)} className="btn-danger flex items-center gap-2 ml-auto">
            <Power size={16} /> Deactivate
          </button>
        )}
      </div>
    </div>
  );
};

export default EmployeeCard;
