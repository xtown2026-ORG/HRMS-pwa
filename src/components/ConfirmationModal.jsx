import React from 'react';
import { X, AlertTriangle, CheckCircle, Info } from 'lucide-react';

const ConfirmationModal = ({ 
  isOpen, 
  title, 
  message, 
  onConfirm, 
  onCancel, 
  confirmText = "Confirm", 
  cancelText = "Cancel",
  type = "danger" // danger, success, info
}) => {
  if (!isOpen) return null;

  const themes = {
    danger: {
      icon: <AlertTriangle className="text-red-500" size={24} />,
      btn: "bg-red-600 hover:bg-red-700 shadow-red-200",
      bg: "bg-red-50"
    },
    success: {
      icon: <CheckCircle className="text-emerald-500" size={24} />,
      btn: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200",
      bg: "bg-emerald-50"
    },
    info: {
      icon: <Info className="text-blue-500" size={24} />,
      btn: "bg-blue-600 hover:bg-blue-700 shadow-blue-200",
      bg: "bg-blue-50"
    }
  };

  const theme = themes[type] || themes.danger;

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className={`w-12 h-12 ${theme.bg} rounded-2xl flex items-center justify-center shrink-0`}>
              {theme.icon}
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 tracking-tight">{title}</h3>
              <p className="text-sm font-bold text-gray-500 mt-1 leading-relaxed">{message}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-4 bg-gray-50 text-gray-400 hover:text-gray-600 font-black rounded-2xl transition-all"
            >
              {cancelText}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onCancel();
              }}
              className={`flex-1 py-4 text-white font-black rounded-2xl transition-all shadow-lg ${theme.btn}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
