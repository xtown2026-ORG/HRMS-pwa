import React, { useState, useEffect } from "react";
import { X, Search, UserPlus, UserMinus, CheckCircle2, Loader2, Settings } from "lucide-react";
import api from "../../services/api";

const ManageGroupModal = ({ isOpen, onClose, group, onGroupUpdated, allEmployees = [] }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);

  useEffect(() => {
    if (group && group.members) {
      setGroupMembers(group.members.map(m => m.employee_id));
    }
  }, [group]);

  if (!isOpen || !group) return null;

  const filteredEmployees = allEmployees.filter(emp => 
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddMember = async (employeeId) => {
    setIsSubmitting(true);
    try {
      const res = await api.post(`/chat/groups/${group.id}/members`, {
        addMemberIds: [employeeId]
      });
      if (res.data?.success) {
        setGroupMembers([...groupMembers, employeeId]);
        onGroupUpdated?.();
      }
    } catch (err) {
      console.error("ADD_MEMBER_ERROR", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (employeeId) => {
    // Prevent removing self or last admin if needed, but for now simple
    setIsSubmitting(true);
    try {
      const res = await api.post(`/chat/groups/${group.id}/members`, {
        removeMemberIds: [employeeId]
      });
      if (res.data?.success) {
        setGroupMembers(groupMembers.filter(id => id !== employeeId));
        onGroupUpdated?.();
      }
    } catch (err) {
      console.error("REMOVE_MEMBER_ERROR", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm("Are you sure you want to exit this group?")) return;
    setIsSubmitting(true);
    try {
      const res = await api.delete(`/chat/groups/${group.id}/leave`);
      if (res.data?.success) {
        onClose();
        onGroupUpdated?.();
      }
    } catch (err) {
      console.error("LEAVE_GROUP_ERROR", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this group?")) return;
    setIsSubmitting(true);
    try {
      const res = await api.delete(`/chat/groups/${group.id}`);
      if (res.data?.success) {
        onClose();
        onGroupUpdated?.();
      }
    } catch (err) {
      console.error("DELETE_GROUP_ERROR", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-xl bg-white rounded-[32px] shadow-[0_20px_70px_-10px_rgba(15,23,42,0.15)] overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Settings size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Manage Group</h2>
              <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mt-0.5">{group.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {/* Search */}
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search to add or remove members..."
              className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-semibold text-slate-700"
            />
          </div>

          <div className="space-y-2">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Group Members</label>
             <div className="grid grid-cols-1 gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredEmployees.map(emp => {
                  const isMember = groupMembers.includes(emp.id);
                  return (
                    <div 
                      key={emp.id}
                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                        isMember ? 'bg-indigo-50/30 border-indigo-100' : 'bg-white border-slate-50 hover:border-slate-200'
                      }`}
                    >
                      <img 
                        src={emp.avatar || `https://ui-avatars.com/api/?background=random&color=fff&name=${encodeURIComponent(emp.name)}`} 
                        className="h-10 w-10 rounded-xl object-cover" 
                        alt="" 
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-black text-slate-700 truncate">{emp.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter truncate">{emp.employee_code}</p>
                      </div>
                      
                      {isMember ? (
                        <button 
                          onClick={() => handleRemoveMember(emp.id)}
                          disabled={isSubmitting}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all"
                        >
                          <UserMinus size={14} />
                          Remove
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleAddMember(emp.id)}
                          disabled={isSubmitting}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all"
                        >
                          <UserPlus size={14} />
                          Add
                        </button>
                      )}
                    </div>
                  );
                })}
             </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex gap-2">
            <button 
              onClick={handleLeaveGroup}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-rose-50 text-rose-600 text-[11px] font-black shadow-sm hover:bg-rose-100 transition-all uppercase tracking-[0.1em]"
            >
              Exit Group
            </button>
            <button 
              onClick={handleDeleteGroup}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-rose-600 text-white text-[11px] font-black shadow-lg shadow-rose-200 hover:bg-rose-700 transition-all uppercase tracking-[0.1em]"
            >
              Delete Group
            </button>
          </div>
          <button onClick={onClose} className="px-8 py-3 rounded-2xl bg-slate-900 text-[11px] font-black text-white shadow-lg hover:bg-slate-800 transition-all uppercase tracking-[0.2em]">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManageGroupModal;
