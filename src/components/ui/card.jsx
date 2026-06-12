import React from 'react';
import { cn } from '../../utils/cn';

export const Card = ({ className, ...props }) => (
  <div
    className={cn(
      'rounded-[16px] border border-slate-200/80 dark:border-white/5 bg-gradient-to-b from-white to-slate-50/80 dark:bg-[rgb(var(--color-card))] shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-sm',
      className
    )}
    {...props}
  />
);

export const CardHeader = ({ className, ...props }) => (
  <div className={cn('p-5 pb-3 flex flex-col gap-1', className)} {...props} />
);

export const CardTitle = ({ className, ...props }) => (
  <h3 className={cn('font-[800] tracking-[-0.02em] text-[rgb(var(--color-text))]', className)} {...props} />
);

export const CardDescription = ({ className, ...props }) => (
  <p className={cn('text-sm text-[rgb(var(--color-muted))]', className)} {...props} />
);

export const CardContent = ({ className, ...props }) => (
  <div className={cn('p-5 pt-2', className)} {...props} />
);
