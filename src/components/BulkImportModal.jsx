import React, { useState } from 'react';
import { X, UploadCloud, Loader2, Download, AlertCircle, CheckCircle } from 'lucide-react';
import { employeesApi } from '../services/attendance.api';

const BulkImportModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const headers = [
      "employee_code",
      "employee_name",
      "surname",
      "branch",
      "department",
      "designation",
      "shift_type",
      "phone_number",
      "emergency_contact",
      "blood_group"
    ];

    const csvContent = headers.join(",") + "\n";

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "employee_template.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await employeesApi.bulkImport(formData);
      setResult(res.data);
      if (res.data.success) {
         onSuccess(); // Triggers re-fetch on parent
      }
    } catch (err) {
      setResult({
        success: false,
        failed: [],
        message: err.response?.data?.message || 'Upload failed'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
  };

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 text-[#f59e0b] rounded-xl flex items-center justify-center">
              <UploadCloud size={20} className="font-bold" />
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-900">Bulk Import Employees</h2>
              <p className="text-gray-500 text-xs font-medium mt-1">Upload CSV up to 1000+ rows directly</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 overflow-y-auto">
          {!result ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-10 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer relative">
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={e => setFile(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <UploadCloud size={48} className="text-gray-300 mb-4" />
                <p className="font-bold text-gray-700">{file ? file.name : 'Click or drag CSV file to upload'}</p>
                <p className="text-sm text-gray-400 mt-1 max-w-xs text-center">Standard formats only. Ensure headers match the template strictly.</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between bg-blue-50/50 border border-blue-100 p-5 rounded-2xl gap-4">
                 <div className="flex items-start gap-4 flex-1">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
                       <AlertCircle className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                       <p className="text-[11px] font-black uppercase text-blue-400 tracking-widest mb-1">Upload Guide</p>
                       <p className="text-xs text-blue-900 leading-relaxed font-bold opacity-80">Please ensure the first row acts as the header. Mapping fields via employee_code checks duplications natively.</p>
                    </div>
                 </div>
                 <button 
                  onClick={handleDownloadTemplate} 
                  className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 px-6 py-3 bg-[#f59e0b] border border-[#f59e0b] text-white hover:bg-[#d97706] text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-amber-200 active:scale-95"
                >
                   <Download size={14} /> Download Template
                 </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
               <div className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${result.success ? (result.failed?.length > 0 ? 'bg-orange-100 text-orange-500' : 'bg-green-100 text-green-500') : 'bg-red-100 text-red-500'}`}>
                    {result.success ? <CheckCircle size={32} /> : <X size={32} />}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-900">Import Complete</h3>
                    <p className="text-sm text-gray-500 font-medium">Processed batch cleanly through SQL upsert buffers.</p>
                  </div>
               </div>
               
               <div className="flex gap-4">
                 <div className="flex-1 bg-green-50 rounded-xl p-4 border border-green-100 flex items-center justify-between">
                    <span className="text-green-800 font-medium">Successfully Added</span>
                    <span className="text-3xl font-black text-green-600">{result.created_count || 0}</span>
                 </div>
                 <div className="flex-1 bg-red-50 rounded-xl p-4 border border-red-100 flex items-center justify-between">
                    <span className="text-red-800 font-medium">Failed Rows</span>
                    <span className="text-3xl font-black text-red-600">{result.failed?.length || 0}</span>
                 </div>
               </div>

               {result.failed?.length > 0 && (
                 <div className="border border-red-100 rounded-xl overflow-hidden bg-white shadow-sm mt-4">
                   <div className="bg-red-50 p-3 border-b border-red-100">
                     <p className="text-xs font-black text-red-800 uppercase tracking-widest">Partial Failure Details</p>
                   </div>
                   <div className="max-h-48 overflow-y-auto">
                     <table className="w-full text-left text-sm divide-y divide-gray-50">
                       <thead className="bg-gray-50 sticky top-0">
                         <tr>
                           <th className="px-4 py-2 font-bold text-gray-500 text-xs uppercase">Row</th>
                           <th className="px-4 py-2 font-bold text-gray-500 text-xs uppercase">Code</th>
                           <th className="px-4 py-2 font-bold text-gray-500 text-xs uppercase">Reason</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-50">
                         {result.failed.map((f, i) => (
                           <tr key={i} className="hover:bg-red-50/50 transition-colors">
                             <td className="px-4 py-3 font-medium text-gray-900">#{f.row}</td>
                             <td className="px-4 py-3 font-medium text-gray-600 font-mono tracking-tighter">{f.employee_code}</td>
                             <td className="px-4 py-3 text-red-600">{f.reason}</td>
                           </tr>
                         ))}
                       </tbody>
                     </table>
                   </div>
                 </div>
               )}
            </div>
          )}
        </div>
        
        <div className="px-8 py-5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-end gap-3 shrink-0">
          {!result ? (
            <>
              <button disabled={isLoading} onClick={onClose} className="px-6 py-2.5 font-bold text-gray-500 hover:bg-gray-200 rounded-xl transition-colors">Cancel</button>
              <button disabled={isLoading || !file} onClick={handleUpload} className="px-8 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-amber-200 disabled:opacity-50 disabled:cursor-not-allowed">
                {isLoading && <Loader2 size={16} className="animate-spin" />}
                {isLoading ? 'Processing CSV...' : 'Start Import'}
              </button>
            </>
          ) : (
            <>
              <button onClick={reset} className="px-6 py-2.5 font-bold text-gray-500 hover:bg-gray-200 rounded-xl transition-colors">Import Another</button>
              <button onClick={onClose} className="px-8 py-2.5 bg-gray-900 hover:bg-black text-white font-bold rounded-xl transition-all shadow-lg shadow-gray-200">Done</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkImportModal;
