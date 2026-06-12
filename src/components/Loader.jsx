import React from 'react';

const Loader = ({ fullPage = false }) => {
  const spinner = (
    <div className="relative w-12 h-12">
      <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
      <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex flex-col items-center justify-center gap-4">
        {spinner}
        <span className="text-sm font-medium text-gray-600 animate-pulse tracking-widest uppercase">Loading...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      {spinner}
      <span className="text-sm font-medium text-gray-500 tracking-wider">Please wait</span>
    </div>
  );
};

export default Loader;
