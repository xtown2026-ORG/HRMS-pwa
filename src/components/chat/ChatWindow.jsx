import React, { useEffect, useRef } from "react";
import { Settings, MessageCircle } from "lucide-react";
import MessageBubble from "./MessageBubble";

const ChatWindow = ({ messages = [], activeUser, onManageClick }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const safeMessages = Array.isArray(messages) ? messages : [];

  return (
    <div className="flex flex-col h-full rounded-[28px] border border-slate-200/80 bg-white/95 overflow-hidden shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-sm">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between"
        style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.95) 100%)' }}>
        <div className="flex items-center gap-4">
          {(() => {
            const fallbackSrc = `https://ui-avatars.com/api/?background=6366f1&color=fff&name=${encodeURIComponent(activeUser?.name || "U")}&bold=true`;
            let imgSrc = fallbackSrc;
            if (activeUser?.avatar) {
              imgSrc = activeUser.avatar.startsWith('http') ? activeUser.avatar : (activeUser.avatar.startsWith('/') ? activeUser.avatar : `/${activeUser.avatar}`);
            }
            return (
              <img
                src={imgSrc}
                className={`h-11 w-11 object-cover shadow-sm ${activeUser?.isGroup ? 'rounded-2xl' : 'rounded-full'}`}
                alt=""
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = fallbackSrc;
                }}
              />
            );
          })()}
          <div>
            <p className="text-[15px] font-extrabold tracking-[-0.02em] text-[rgb(var(--color-text))]">
              {activeUser?.name || "Select a conversation"}
            </p>
            <p className="text-[12px] font-semibold text-[rgb(var(--color-muted))]">
              {activeUser?.isGroup
                ? `${activeUser?.member_count || activeUser?.members?.length || 0} Members`
                : activeUser?.status === "ACTIVE" ? "● Online" : activeUser?.status || "Select to chat"}
            </p>
          </div>
        </div>
        {activeUser?.isGroup && activeUser.id !== 'group_workzen' && (
          <button
            onClick={onManageClick}
            className="p-2.5 rounded-xl transition-all shadow-sm"
            style={{ background: 'rgba(var(--color-primary),0.08)', color: 'rgb(var(--color-primary))' }}
            title="Manage Group Members"
          >
            <Settings size={18} />
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
        style={{ background: 'linear-gradient(180deg, rgba(var(--color-bg),0.4) 0%, rgba(var(--color-bg),0.25) 100%)' }}>
        {safeMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-center">
            <div className="h-16 w-16 rounded-3xl flex items-center justify-center mb-4"
              style={{ background: 'rgba(var(--color-primary),0.1)' }}>
              <MessageCircle size={28} style={{ color: 'rgb(var(--color-primary))' }} />
            </div>
            <p className="text-sm font-black uppercase tracking-widest" style={{ color: 'rgb(var(--color-muted))' }}>
              No Messages Yet
            </p>
            <p className="text-xs font-medium mt-1" style={{ color: 'rgb(var(--color-muted))' }}>
              Start the conversation below!
            </p>
          </div>
        ) : (
          safeMessages.map((msg, idx) => (
            <MessageBubble key={msg?.id || idx} message={msg} isMine={msg?.isMine} isGroup={activeUser?.isGroup} />
          ))
        )}
      </div>
    </div>
  );
};

export default ChatWindow;
