import React from "react";

const MessageBubble = ({ message, isMine, isGroup }) => {
  const bubbleBase =
    "inline-block rounded-[20px] px-4 py-3 text-sm leading-6 break-words max-w-[65%] shadow-[0_8px_20px_rgba(15,23,42,0.07)]";

  const mineStyle = {
    background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    color: '#ffffff',
  };

  const otherStyle = {
    background: 'rgba(255,255,255,0.98)',
    color: 'rgb(var(--color-text))',
    border: '1px solid rgba(var(--color-border),0.8)',
  };

  const time = message?.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : message?.time || "";

  return (
    <div className={`flex flex-col gap-1 ${isMine ? "items-end" : "items-start"} animate-in slide-in-from-bottom-2 duration-300`}>
      {!isMine && isGroup && message?.sender?.name && (
        <span className="text-[10px] font-black uppercase tracking-widest ml-2 mb-0.5"
          style={{ color: 'rgb(var(--color-primary))' }}>
          {message.sender.name}
        </span>
      )}
      <span
        className={`${bubbleBase} font-medium`}
        style={isMine ? mineStyle : otherStyle}
      >
        {message?.text || ""}
      </span>
      {time && (
        <span className="text-[11px] font-medium mx-1" style={{ color: 'rgb(var(--color-muted))' }}>
          {time}
        </span>
      )}
    </div>
  );
};

export default MessageBubble;
