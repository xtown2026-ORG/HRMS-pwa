import React from 'react';
import { cn } from '../utils/cn';

const StatusBadge = ({ status }) => {
  const map = {
    Present: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    Absent: 'bg-rose-50 text-rose-700 ring-rose-100',
    Late: 'bg-amber-50 text-amber-700 ring-amber-100',
    Leave: 'bg-blue-50 text-blue-700 ring-blue-100',
  };
  return (
    <span className={cn('inline-flex items-center px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] rounded-full ring-1', map[status] || 'bg-slate-50 text-slate-600 ring-slate-100')}>
      {status}
    </span>
  );
};

const Table = ({ columns, data }) => {
  if (!data?.length) return null;

  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 dark:border-white/10 dark:bg-[rgb(var(--color-card))] shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-3">
          <thead className="bg-transparent">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-6 py-5 text-left text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-400 dark:text-[rgb(var(--color-muted))]"
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y-0">
            {data.map((row) => (
              <tr key={row.id} className="group hover:translate-y-[-1px] transition-all">
                {columns.map((col) => (
                  <td key={col.key} className="px-6 py-5 text-sm font-semibold text-[rgb(var(--color-text))] whitespace-nowrap bg-white dark:bg-[rgb(var(--color-card))] border-t border-b border-slate-100 dark:border-white/5 first:rounded-l-[22px] last:rounded-r-[22px]">
                    {col.render
                      ? col.render(row[col.key], row)
                      : col.key === 'status'
                        ? <StatusBadge status={row[col.key]} />
                        : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Table;
