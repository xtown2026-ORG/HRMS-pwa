import React from "react";

const ChatUserList = ({ users = [], groups = [], officialGroup, activeId, onSelect }) => {
  const renderItem = (u, isGroup = false) => {
    const isActive = u?.id === activeId;
    return (
      <button
        key={u?.id || u?.name}
        onClick={() => onSelect?.({ ...u, isGroup })}
        className={`group w-full flex items-center gap-3 px-3 py-3 rounded-[20px] border transition-all text-left mb-1.5 ${
          isActive
            ? "border-[rgba(var(--color-primary),0.18)] bg-[rgb(var(--color-primary-soft))] shadow-sm"
            : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50/80"
        }`}
      >
        <div className="relative">
          {(() => {
            const fallbackSrc = `https://ui-avatars.com/api/?background=${isGroup ? '6366f1' : 'random'}&color=fff&name=${encodeURIComponent(u?.name || "User")}`;
            let imgSrc = fallbackSrc;
            if (u?.avatar) {
              imgSrc = u.avatar.startsWith('http') ? u.avatar : (u.avatar.startsWith('/') ? u.avatar : `/${u.avatar}`);
            }
            return (
              <img
                src={imgSrc}
                alt={u?.name}
                className={`h-11 w-11 object-cover flex-shrink-0 ${isGroup ? 'rounded-2xl' : 'rounded-full'}`}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = fallbackSrc;
                }}
              />
            );
          })()}
          {!isGroup && u?.status === "ACTIVE" && (
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"></span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold tracking-[-0.02em] text-[rgb(var(--color-text))] truncate">{u?.name || "User"}</p>
          <p className="text-[12px] font-medium text-[rgb(var(--color-muted))] truncate">
            {isGroup ? `${u?.member_count || u?.members?.length || 0} Members` : u?.employee_code ? `${u.employee_code}` : u?.lastMessage || "Direct Message"}
          </p>
        </div>
        {isGroup && (
          <span className="ml-2 inline-flex h-5 items-center justify-center rounded-lg px-1.5 text-[9px] font-black uppercase tracking-tighter shadow-sm"
            style={{ color: 'rgb(var(--color-primary))', background: 'rgba(var(--color-primary),0.1)', border: '1px solid rgba(var(--color-primary),0.15)' }}>
            Group
          </span>
        )}
      </button>
    );
  };

  const SectionHeader = ({ title, count }) => (
    <div className="flex items-center justify-between px-2 mb-3 mt-6 first:mt-2">
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em]"
        style={{ color: 'rgb(var(--color-muted))' }}>{title}</h3>
      {count > 0 && (
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
          style={{ color: 'rgb(var(--color-primary))', background: 'rgba(var(--color-primary),0.1)' }}>
          {count}
        </span>
      )}
    </div>
  );

  return (
    <div className="w-full pb-8">
      {officialGroup && (
        <>
          <SectionHeader title="Official" count={1} />
          {renderItem(officialGroup, true)}
        </>
      )}

      {groups.length > 0 && (
        <>
          <SectionHeader title="Custom Groups" count={groups.length} />
          {groups.map((g) => renderItem(g, true))}
        </>
      )}

      {users.length > 0 && (
        <>
          <SectionHeader title="Direct Messages" count={users.length} />
          {users.map((u) => renderItem(u, false))}
        </>
      )}

      {(!users.length && !groups.length && !officialGroup) && (
        <div className="text-center py-10">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest italic">No conversations</p>
        </div>
      )}
    </div>
  );
};

export default ChatUserList;
