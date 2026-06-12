import React from 'react';
import { cn } from '../../utils/cn';

const variants = {
  default: 'bg-[rgb(var(--color-primary))] text-white shadow-sm hover:shadow-md hover:-translate-y-0.5',
  outline: 'border border-black/10 dark:border-white/10 text-[rgb(var(--color-text))] bg-[rgb(var(--color-card))] hover:bg-black/5',
  ghost: 'text-[rgb(var(--color-text))] hover:bg-black/5 dark:hover:bg-white/5',
};

const sizes = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-9 px-3 text-sm',
  lg: 'h-11 px-5 text-sm',
};

export const Button = React.forwardRef(({ className, variant = 'default', size = 'default', ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center rounded-xl font-semibold transition-all disabled:opacity-60 disabled:pointer-events-none active:translate-y-[1px]',
      variants[variant],
      sizes[size],
      className
    )}
    {...props}
  />
));

Button.displayName = 'Button';
