import React from 'react';
import { cn } from '../../utils/cn';

export const Badge = ({ variant = 'default', className, children }) => {
  const variants = {
    default: 'bg-[rgba(var(--color-primary),0.12)] text-[rgb(var(--color-primary))]',
    outline: 'border border-black/10 dark:border-white/10 text-[rgb(var(--color-text))]',
    success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
    warning: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
    danger: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold', variants[variant], className)}>
      {children}
    </span>
  );
};
