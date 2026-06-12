import React, { useEffect, useRef } from 'react';
import { cn } from '../utils/cn';

/**
 * Reusable Dropdown component for UI consistency.
 * Matches the 'attendance style' design system.
 */
const Dropdown = ({ isOpen, onClose, children, className, width = '320px' }) => {
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleDocumentPointerDown = (event) => {
      const clickedTrigger = event.target.closest?.('[data-dropdown-trigger]');
      if (clickedTrigger) return;

      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose?.();
      }
    };

    const handleDocumentKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown);
    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/10 backdrop-blur-[2px]"
        onPointerDown={onClose}
        aria-hidden="true"
      />

      <div
        className={cn(
          'absolute right-0 top-full z-50 mt-3 overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/95 p-4 shadow-[0_30px_80px_rgba(15,23,42,0.14)] backdrop-blur-2xl',
          className
        )}
        style={{ width }}
        ref={dropdownRef}
        role="dialog"
        aria-modal="true"
      >
        <div className="space-y-3">
          {children}
        </div>
      </div>
    </>
  );
};

export default Dropdown;
