import React from 'react';
import { cn } from '../../utils/cn';

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full rounded-lg border border-black/10 dark:border-white/10 bg-[rgb(var(--color-card))] px-3 py-2 text-sm text-[rgb(var(--color-text))] shadow-sm outline-none transition focus:ring-2 focus:ring-[rgba(var(--color-primary),0.25)] focus:border-[rgba(var(--color-primary),0.4)] placeholder:text-[rgb(var(--color-muted))]',
      className
    )}
    {...props}
  />
));

Input.displayName = 'Input';
