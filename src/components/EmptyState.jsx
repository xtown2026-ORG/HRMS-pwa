import React from 'react';
import { Users } from 'lucide-react';

const EmptyState = ({ title = 'No personnel found', subtitle = 'Try adjusting your filters or add a new teammate.' }) => (
  <div className="rounded-2xl border border-dashed border-black/10 dark:border-white/10 bg-[rgb(var(--color-card))] p-10 text-center space-y-4 shadow-[var(--shadow-soft)]">
    <div className="mx-auto w-14 h-14 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center text-[rgb(var(--color-primary))]">
      <Users className="w-6 h-6" />
    </div>
    <div className="text-xl font-bold text-[rgb(var(--color-text))]">{title}</div>
    <p className="text-sm text-[rgb(var(--color-muted))] max-w-md mx-auto">{subtitle}</p>
  </div>
);

export default EmptyState;
