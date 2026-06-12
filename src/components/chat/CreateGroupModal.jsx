import React, { useState, useEffect } from "react";
import { X, Search, Users, UserPlus, CheckCircle2, Loader2 } from "lucide-react";
import api from "../../services/api";

const CreateGroupModal = ({ isOpen, onClose, onGroupCreated, employees = [] }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleMember = (emp) => {
    if (selectedMembers.find(m => m.id === emp.id)) {
      setSelectedMembers(selectedMembers.filter(m => m.id !== emp.id));
    } else {
      setSelectedMembers([...selectedMembers, emp]);
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await api.post("/chat/groups", {
        name,
        description,
        memberIds: selectedMembers.map(m => m.id)
      });
      if (res.data?.success) {
        onGroupCreated?.(res.data.data);
        onClose();
        setName("");
        setDescription("");
        setSelectedMembers([]);
      }
    } catch (err) {
      console.error("CREATE_GROUP_ERROR", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-2xl bg-white rounded-[32px] shadow-[0_20px_70px_-10px_rgba(15,23,42,0.15)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Create New Group</h2>
            <p className="text-sm text-slate-500 font-medium mt-0.5">Start a collaborative workspace</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Metadata Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Group Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Project Alpha"
                className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-slate-700"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Description</label>
              <input 
                type="text" 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the purpose"
                className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-slate-700"
              />
            </div>
          </div>

          {/* Member Selection Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Members</label>
              <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full uppercase tracking-widest">
                {selectedMembers.length} Selected
              </span>
            </div>

            {/* Selected Member Chips */}
            <div className="flex flex-wrap gap-2 min-h-[44px] p-2 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              {selectedMembers.length === 0 ? (
                <p className="text-xs text-slate-400 font-medium italic p-2 ml-1">No members selected yet...</p>
              ) : (
                selectedMembers.map(m => (
                  <div key={m.id} className="flex items-center gap-2 bg-white border border-slate-100 pl-1.5 pr-2.5 py-1 rounded-xl shadow-sm animate-in zoom-in-95 duration-200">
                    <img src={m.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name)}`} className="h-5 w-5 rounded-lg" alt="" />
                    <span className="text-[11px] font-bold text-slate-700">{m.name}</span>
                    <button onClick={() => toggleMember(m)} className="p-0.5 hover:bg-slate-100 rounded-md">
                      <X size={10} className="text-slate-400" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Search and List */}
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employees by name or code..."
                className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-semibold text-slate-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredEmployees.map(emp => {
                const isSelected = selectedMembers.some(m => m.id === emp.id);
                return (
                  <button 
                    key={emp.id}
                    onClick={() => toggleMember(emp)}
                    className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                      isSelected ? 'bg-indigo-50 border-indigo-200 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative">
                      <img 
                        src={emp.avatar || `https://ui-avatars.com/api/?background=random&color=fff&name=${encodeURIComponent(emp.name)}`} 
                        className="h-10 w-10 rounded-xl object-cover" 
                        alt="" 
                      />
                      {isSelected && (
                        <div className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white rounded-full p-0.5 border-2 border-white">
                          <CheckCircle2 size={10} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[13px] font-black truncate ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{emp.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter truncate">{emp.employee_code} • {emp.unit?.unit_name || 'Staff'}</p>
                    </div>
                    {!isSelected && (
                      <UserPlus size={16} className="text-slate-300 group-hover:text-indigo-400 transition-colors mr-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
          <button onClick={onClose} className="px-6 py-3 rounded-2xl text-[13px] font-black text-slate-500 hover:bg-slate-100 transition-all uppercase tracking-widest">
            Cancel
          </button>
          <button 
            onClick={handleCreate} 
            disabled={isSubmitting || !name.trim()}
            className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-indigo-600 text-[13px] font-black text-white shadow-[0_10px_25px_-5px_rgba(79,70,229,0.4)] hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all uppercase tracking-widest"
          >
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
            Create Group
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGroupModal;
