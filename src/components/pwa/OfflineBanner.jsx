import React from 'react';
import { WifiOff } from 'lucide-react';
import { usePWA } from '../../hooks/usePWA';

const OfflineBanner = () => {
  const { isOffline } = usePWA();

  if (!isOffline) return null;

  return (
    <div className="bg-red-500 text-white px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300 sticky top-0 z-[150]">
      <WifiOff size={14} />
      <span>You are currently offline. Some features may be unavailable.</span>
    </div>
  );
};

export default OfflineBanner;
