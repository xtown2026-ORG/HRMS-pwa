import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

const MainLayout = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef(null);

  const toggleSidebar = () => {
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    document.body.style.overflow = 'auto';

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0, left: 0, behavior: 'auto' });
    if (typeof window !== 'undefined') {
      window.scrollTo?.({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [location.pathname]);

  return (
    <div className="fixed inset-0 bg-[rgb(var(--color-bg))] text-[rgb(var(--color-text))]">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at top left, rgba(124,58,237,0.12), transparent 28%), radial-gradient(circle at top right, rgba(168,85,247,0.10), transparent 24%), radial-gradient(circle at bottom left, rgba(124,58,237,0.08), transparent 18%)',
        }}
      />
      <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
        <div className="relative flex min-h-0 flex-1 overflow-hidden px-0 py-0 lg:px-6 lg:py-6">
          <Sidebar open={open} onClose={() => setOpen(false)} />
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <Topbar onToggleSidebar={toggleSidebar} />
            <main ref={mainRef} className="main-content relative min-h-0 flex-1 overflow-y-auto px-0 pb-6 pt-6">
              <div className="layout-wrapper page-stack">
                <Outlet />
              </div>
            </main>
          </div>
        </div>
        <footer className="shrink-0 border-t border-white/60 bg-white/70 px-6 py-3 text-center text-[11px] text-[rgb(var(--color-muted))] backdrop-blur">
          Powered by xtown technologies private limited
        </footer>
      </div>
    </div>
  );
};

export default MainLayout;
