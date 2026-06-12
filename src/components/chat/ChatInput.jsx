import React, { useState } from "react";
import { Send } from "lucide-react";

const ChatInput = ({ onSend, disabled }) => {
  const [text, setText] = useState("");

  const handleSend = () => {
    if (!text.trim()) return;
    onSend?.(text.trim());
    setText("");
  };

  return (
    <div className="flex items-center gap-3 rounded-[24px] border border-slate-200/80 bg-white/95 px-4 py-3 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur-sm">
      <input
        className="flex-1 bg-transparent outline-none text-sm font-medium text-[rgb(var(--color-text))] placeholder:text-[rgb(var(--color-muted))]"
        placeholder="Type a message..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
        disabled={disabled}
      />
      <button
        onClick={handleSend}
        disabled={disabled || !text.trim()}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[18px] text-white text-sm font-black uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95 hover:brightness-110"
        style={{ background: 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)', boxShadow: '0 10px 25px -5px rgba(99,102,241,0.35)' }}
      >
        <Send size={15} />
        Send
      </button>
    </div>
  );
};

export default ChatInput;
