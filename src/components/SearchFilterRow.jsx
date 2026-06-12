import React from "react";

export default function SearchFilterRow({
  value = "",
  onChange = () => {},
  rowCount = 10,
  onRowCountChange = () => {},
  rowOptions = [10, 25, 50, 100],
  extraControls = null,
  variant = "highdmin",
  size = "md", // supported: sm, md
}) {
  const isSmall = size === "sm";
  const wrapperPadding = isSmall ? "p-1" : "p-2";
  const inputHeight = isSmall ? "h-8 md:h-9" : "h-11 md:h-12";
  const selectHeight = isSmall ? "h-8 md:h-9 w-24 md:w-28" : "h-11 md:h-12 w-28 md:w-36";
  const iconSize = isSmall ? "w-3 h-3" : "w-4 h-4";
  // Highdmin-inspired compact detached look using Tailwind only
  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="flex-1 flex items-center gap-2">
          <div className={`relative flex-1 bg-white border border-gray-100 shadow-sm rounded-md ${wrapperPadding} flex items-center`}>
            <span className={`ml-2 flex items-center text-gray-400 pointer-events-none ${iconSize}`}>
              <svg className={iconSize} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
            </span>

            <input
              type="search"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Search employees, codes or names..."
              aria-label="Search employees"
              className={`ml-3 ${inputHeight} w-full min-w-0 pr-4 rounded-md bg-transparent text-sm text-gray-700 placeholder-gray-400 focus:outline-none`}
            />
          </div>

          <div className="flex-shrink-0">
            <label className="sr-only">Rows</label>
            <div className="bg-white border border-gray-100 shadow-sm rounded-md">
              <select
                value={rowCount}
                onChange={(e) => onRowCountChange(Number(e.target.value))}
                className={`${selectHeight} pl-2 pr-3 bg-transparent text-sm text-gray-700 rounded-md focus:outline-none`}
              >
                {rowOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} / page
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-2">
          {extraControls}
        </div>
      </div>
    </div>
  );
}
