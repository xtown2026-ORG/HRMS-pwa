import React from "react";

export default function StatusFilterButtons({ value, onChange, options = [], className = "", sizeClass = "h-10" }) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`} role="tablist">
      {options.map((opt) => {
        const active = String(opt.value) === String(value);
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`flex items-center ${sizeClass} px-3 rounded-full text-sm font-semibold transition-border ${
              active
                ? "bg-[var(--primary)] text-white border border-[var(--primary)]"
                : "bg-slate-100 text-slate-700 border border-transparent hover:bg-slate-200"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
