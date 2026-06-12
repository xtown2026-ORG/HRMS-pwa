import React from 'react';
import { cn } from '../utils/cn';

const Card = ({
  title,
  value,
  icon: Icon,
  trend,
  accent = 'var(--color-primary)',
  className,
  children,
}) => (
  <div
    className={cn(
      'h-full rounded-[16px] p-5 bg-gradient-to-b from-white to-slate-50/70 dark:bg-[rgb(var(--color-card))] border border-slate-200/80 dark:border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.08)] flex flex-col justify-between transition duration-200 hover:-translate-y-1.5 hover:shadow-[0_16px_36px_rgba(0,0,0,0.10)] backdrop-blur-sm',
      className
    )}
  >
    <div className="flex items-start justify-between mb-4">
      <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-500 dark:text-[rgb(var(--color-muted))]">{title}</div>
      {Icon && (
        <div
          className="w-11 h-11 rounded-[16px] flex items-center justify-center text-white shadow-[0_10px_24px_rgba(0,0,0,0.10)]"
          style={{ background: `linear-gradient(135deg, rgb(${accent}) 0%, color-mix(in srgb, rgb(${accent}) 78%, #000000) 100%)` }}
        >
          <Icon size={18} />
        </div>
      )}
    </div>
    {children ? (
      <div className="flex-1">{children}</div>
    ) : (
      <div className="flex items-end justify-between">
        <div className="text-3xl sm:text-[2rem] font-black tracking-tight text-[rgb(var(--color-text))]">
          {value}
        </div>
        {trend && (
          <div
            className={cn(
              'text-xs font-semibold px-3 py-1.5 rounded-full',
              trend.positive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            )}
          >
            {trend.label}
          </div>
        )}
      </div>
    )}
  </div>
);

export default Card;
