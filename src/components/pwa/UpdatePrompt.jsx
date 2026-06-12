import React from 'react';
import { RefreshCw, X } from 'lucide-react';

const UpdatePrompt = ({ show, onUpdate, onClose }) => {
  if (!show) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="bg-gray-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 border border-white/10 backdrop-blur-xl bg-opacity-95">
        <div className="flex items-center gap-3">
          <div className="bg-blue-500/20 p-2 rounded-xl">
            <RefreshCw size={20} className="text-blue-400 animate-spin-slow" />
          </div>
          <div>
            <p className="font-bold text-sm">New version available</p>
            <p className="text-xs text-gray-400">Update now to get the latest features</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onUpdate}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors"
          >
            Update
          </button>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpdatePrompt;
