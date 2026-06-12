import React from "react";
import { Mail, Phone, MoreVertical } from "lucide-react";

const statusThemes = {
  ACTIVE: { badge: "bg-emerald-700 text-emerald-50", card: "bg-[#0d3622]" },
  INACTIVE: { badge: "bg-gray-700 text-gray-100", card: "bg-[#111827]" },
  PROBATION: { badge: "bg-amber-700 text-amber-50", card: "bg-[#2d1b08]" },
  RESIGNED: { badge: "bg-rose-700 text-rose-50", card: "bg-[#2b0f16]" },
  DEFAULT: { badge: "bg-gray-700 text-gray-100", card: "bg-[#111827]" },
};

const EmployeeShowcaseCard = ({ employee = {} }) => {
  const safe = typeof employee === "object" && employee ? employee : {};
  const name = safe.name || safe.full_name || safe.username || "Unknown";
  const role = safe.designation || "—";
  const dept = safe.department || safe.department_name || "—";
  const hired = safe.joining_date || safe.doj || "—";
  const email = safe.email || "—";
  const phone = safe.phone || safe.mobile || "—";
  const statusKey = String(safe.status || "").toUpperCase();
  const theme = statusThemes[statusKey] || statusThemes.DEFAULT;
  const avatar =
    safe.profile_image ||
    `https://ui-avatars.com/api/?background=random&color=fff&name=${encodeURIComponent(name)}`;

  return (
    <div
      className={`rounded-2xl border border-white/5 shadow-lg p-4 text-white flex flex-col gap-4 transition hover:scale-[1.01] hover:shadow-xl`}
      style={{ backgroundColor: theme.card }}
    >
      <div className="flex items-start justify-between">
        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${theme.badge}`}>
          {statusKey || "UNKNOWN"}
        </span>
        <button className="text-white/70 hover:text-white">
          <MoreVertical size={18} />
        </button>
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <img
          src={avatar}
          alt={name}
          className="h-20 w-20 rounded-2xl object-cover border border-white/10 shadow-inner"
        />
        <div>
          <p className="text-lg font-semibold leading-tight">{name}</p>
          <p className="text-sm text-white/70">{role}</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm space-y-3">
        <div className="flex justify-between text-white/80">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-white/50">Department</p>
            <p className="font-medium">{dept}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wide text-white/50">Hired Date</p>
            <p className="font-medium">{hired}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-white/80">
          <Mail size={16} />
          <span className="truncate">{email}</span>
        </div>
        <div className="flex items-center gap-2 text-white/80">
          <Phone size={16} />
          <span>{phone}</span>
        </div>
      </div>
    </div>
  );
};

export default EmployeeShowcaseCard;
