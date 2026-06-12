import React from 'react';
import { Download } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { usePWA } from '../../hooks/usePWA';
import logo from '../../../Logo/Screenshot 2026-04-04 170831.png';

const InstallAppButton = ({ userRole }) => {
  const { isInstallable, isInstalled, installApp } = usePWA();
  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = React.useState(false);

  const isPublicPage = window.location.pathname === '/login' || window.location.pathname === '/';
  const isEmployee = userRole?.toUpperCase() === 'EMPLOYEE' || 
                     userRole?.toUpperCase() === 'USER' ||
                     window.location.pathname.startsWith('/attendance');

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setHasMoved(false);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    // Threshold to distinguish click from drag
    if (Math.abs(newX - position.x) > 5 || Math.abs(newY - position.y) > 5) {
      setHasMoved(true);
    }
    
    setPosition({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setHasMoved(false);
    const touch = e.touches[0];
    setDragStart({
      x: touch.clientX - position.x,
      y: touch.clientY - position.y
    });
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const newX = touch.clientX - dragStart.x;
    const newY = touch.clientY - dragStart.y;
    
    if (Math.abs(newX - position.x) > 5 || Math.abs(newY - position.y) > 5) {
      setHasMoved(true);
    }
    
    setPosition({ x: newX, y: newY });
  };

  const handleInstallClick = (e) => {
    // Only trigger if it wasn't a drag operation
    if (hasMoved) return;
    
    if (isInstallable) {
      installApp();
    } else {
      toast.error("Installation ready: Click the 'three dots' menu in your browser and select 'Install' or 'Add to Home Screen'.", {
        duration: 5000,
        position: 'bottom-center',
      });
    }
  };

  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging]);

  const buttonContent = (
    <button
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onClick={handleInstallClick}
      style={{
        transform: `translate(calc(-50% + ${position.x}px), ${position.y}px)`,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none'
      }}
      className={`fixed bottom-10 left-1/2 z-[1000] w-max group flex items-center gap-3 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-[24px] text-sm font-extrabold transition-shadow active:scale-95 shadow-[0_15px_45px_rgba(37,99,235,0.45)] hover:shadow-[0_20px_55px_rgba(37,99,235,0.55)] border border-white/20 backdrop-blur-lg ${!isDragging ? 'animate-bounce-subtle' : ''}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 p-2 overflow-hidden ring-1 ring-white/30 group-hover:rotate-6 transition-transform pointer-events-none">
        <img src={logo} alt="Logo" className="h-full w-full object-cover rounded-xl" />
      </div>
      <div className="flex flex-col items-start leading-tight text-left pointer-events-none">
        <span className="text-[11px] opacity-75 font-semibold uppercase tracking-[0.12em] mb-0.5">Quick Access</span>
        <span className="whitespace-nowrap text-[16px]">Download HRMS App</span>
      </div>
      
      <div className="ml-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 group-hover:bg-white/25 transition-colors pointer-events-none">
        <Download size={20} className="opacity-90 group-hover:translate-y-0.5 transition-transform" />
      </div>
      
      {/* Dynamic Glow */}
      <div className="absolute inset-0 rounded-[24px] bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      
      {/* Live Status indicator */}
      <span className="absolute -top-1 -right-1 flex h-5 w-5 pointer-events-none">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-5 w-5 bg-blue-500 border-2 border-white shadow-lg flex items-center justify-center">
          <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse"></div>
        </span>
      </span>
    </button>
  );

  // Final check: If already installed, or if not installable and not a public page, don't render anything
  if (isInstalled || (!isInstallable && !isPublicPage)) {
    return null;
  }

  return buttonContent;
};

export default InstallAppButton;
