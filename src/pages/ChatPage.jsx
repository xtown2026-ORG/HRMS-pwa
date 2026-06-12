import React, { useEffect, useState, useCallback } from "react";
import { Users } from "lucide-react";
import ChatUserList from "../components/chat/ChatUserList";
import ChatWindow from "../components/chat/ChatWindow";
import ChatInput from "../components/chat/ChatInput";
import CreateGroupModal from "../components/chat/CreateGroupModal";
import ManageGroupModal from "../components/chat/ManageGroupModal";
import api from '../services/api';
import { employeesApi, integrationsApi } from "../services/attendance.api";
import { getStoredUser } from "../utils/storage";

const ChatPage = () => {
  const currentUser = getStoredUser();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);

  const officialGroup = {
    id: 'group_workzen',
    name: 'WorkZen Team',
    isGroup: true,
    avatar: 'https://ui-avatars.com/api/?background=6366f1&color=fff&name=WT&bold=true',
    employee_code: 'GENERAL',
    lastMessage: 'Workspace Discussion',
    time: 'GLOBAL',
    status: 'ACTIVE',
    member_count: users.length + 1,
    members: [], // Logic for members can be added if needed
    unit: { unit_name: 'Institutional Portal' }
  };

  const fetchUsers = useCallback(async () => {
    try {
      const conversationsRes = await api.get("/chat/conversations");
      const conversationList = Array.isArray(conversationsRes?.data?.data) ? conversationsRes.data.data : [];

      const data = conversationList.map((employee) => ({
        id: employee.id,
        name: employee.name || "Employee",
        avatar: employee.avatar || "",
        employee_code: employee.employee_code || "",
        lastMessage: employee.unit?.unit_name || "Official Employee",
        time: employee.unit?.code || "",
        status: "ACTIVE",
        unit: employee.unit || null,
      }));

      if (data.length === 0) {
        const integrationRes = await integrationsApi.get();
        const integrationActive = Boolean(integrationRes?.data?.data?.integration?.is_enabled);
        if (integrationActive) {
          setUsers([]);
          setActiveUser(null);
          return;
        }

        const res = await employeesApi.listDeviceProcessed();
        const empPayload = res?.data?.data ?? {};
        const officialEmployees = Array.isArray(empPayload)
          ? empPayload
          : Array.isArray(empPayload.official)
          ? empPayload.official
          : [];
        const activeRoster = officialEmployees
          .filter((employee) => employee?.status === "ACTIVE")
          .filter((employee) => String(employee?.user_id || "") !== String(currentUser?.id || ""));

        const fallbackData = [officialGroup, ...activeRoster.map((employee) => ({
          id: employee.id,
          name: [employee.name, employee.surname].filter(Boolean).join(" ").trim() || employee.name || "Employee",
          avatar: employee.profile_image || "",
          employee_code: employee.employee_code || "",
          lastMessage: employee.designationInfo?.name || employee.designation || "Official Employee",
          time: employee.unit?.unit_name || "",
          status: employee.status || "ACTIVE",
          unit: employee.unit || null,
        }))];

        setUsers(fallbackData);
        if (fallbackData.length > 0) {
          setActiveUser((current) => (current && fallbackData.some((item) => String(item.id) === String(current.id)) ? current : fallbackData[0]));
        }
        return;
      }

      const finalData = data;
      setUsers(finalData);
      
      // Default to official group if nothing is active
      if (!activeUser) {
        setActiveUser(officialGroup);
      }
    } catch (err) {
      setUsers([]);
      console.error("CHAT_USERS_ERROR", err);
    }
  }, [currentUser?.id]);

  const fetchGroups = useCallback(async () => {
    try {
      const res = await api.get("/chat/groups");
      if (res.data?.success) {
        setGroups(res.data.data.map(g => ({ ...g, isGroup: true })));
      }
    } catch (err) {
      console.error("CHAT_GROUPS_ERROR", err);
    }
  }, []);

  const fetchMessages = useCallback(async (id, isGroup) => {
    if (!id) return;
    setLoadingMessages(true);
    try {
      const endpoint = isGroup 
        ? (id === 'group_workzen' ? `/chat/messages/global` : `/chat/messages/group/${id}`)
        : `/chat/messages/${id}`;
        
      const res = await api.get(endpoint);
      const data = res?.data?.data || res?.data || [];
      const mapped = (Array.isArray(data) ? data : []).map(msg => ({
        ...msg,
        isMine: String(msg.from_id) === String(currentUser?.employee_id || currentUser?.employeeId)
      }));
      setMessages(mapped);
    } catch (err) {
      console.error("CHAT_MESSAGES_ERROR", err);
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, [currentUser?.employee_id, currentUser?.employeeId]);

  useEffect(() => {
    fetchUsers();
    fetchGroups();
  }, [fetchUsers, fetchGroups]);

  useEffect(() => {
    const handleIntegrationChange = () => {
      setUsers([]);
      setActiveUser(null);
      setMessages([]);
      fetchUsers();
    };

    window.addEventListener("integrationchange", handleIntegrationChange);
    return () => window.removeEventListener("integrationchange", handleIntegrationChange);
  }, [fetchUsers]);

  useEffect(() => {
    if (activeUser?.id) {
      fetchMessages(activeUser.id, activeUser.isGroup);
    } else {
      setMessages([]);
    }
  }, [activeUser, fetchMessages]);

  const handleSend = async (text) => {
    if (!activeUser?.id) return;
    try {
      if (activeUser.id === 'group_workzen') {
        // Official Global Group (WorkZen Team)
        await api.post("/chat/send", { to: null, text });
      } else if (activeUser.isGroup) {
        // Custom Private Group
        await api.post("/chat/send/group", { groupId: activeUser.id, text });
      } else {
        // 1-to-1 Direct Message
        await api.post("/chat/send", { to: activeUser.id, text });
      }
      await fetchMessages(activeUser.id, activeUser.isGroup);
    } catch (err) {
      console.error("CHAT_SEND_ERROR", err);
    }
  };

  return (
    <div className="layout-wrapper page-stack">
      <div className="flex items-center justify-between">
        <div>
          <p className="section-title">Workspace</p>
          <h1 className="title-text mt-1 text-[28px] sm:text-[32px]">Chat</h1>
        </div>
        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="btn btn-primary flex items-center gap-2 px-6 py-2.5 text-[13px] font-black uppercase tracking-widest"
        >
          <Users size={16} />
          <span>Create Group</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-stretch">
        <div className="rounded-[28px] border border-slate-200/80 bg-white/95 p-4 shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-sm overflow-hidden">
          <div className="mb-3 px-1">
            <p className="section-title">Official Employees</p>
            <p className="mt-1 text-sm text-[rgb(var(--color-muted))]">Select a conversation</p>
          </div>
          <div className="h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
            <ChatUserList 
              users={users} 
              groups={groups}
              officialGroup={officialGroup}
              activeId={activeUser?.id} 
              onSelect={setActiveUser} 
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 h-[70vh]">
          <ChatWindow 
            messages={messages} 
            activeUser={activeUser} 
            onManageClick={() => setIsManageModalOpen(true)}
          />
          <ChatInput onSend={handleSend} disabled={!activeUser || loadingMessages} />
        </div>
      </div>

      <CreateGroupModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)}
        onGroupCreated={(newGroup) => {
          fetchGroups();
          setActiveUser({ ...newGroup, isGroup: true });
        }}
        employees={users}
      />

      <ManageGroupModal
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        group={activeUser}
        allEmployees={users}
        onGroupUpdated={() => {
          fetchGroups();
        }}
      />
    </div>
  );
};

export default ChatPage;
