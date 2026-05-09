import { useState, useEffect, useRef, ChangeEvent, KeyboardEvent, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, Settings2, SkipForward, AlertCircle, Shield, Check, CheckCheck, Radar, Heart } from "lucide-react";
import { socket } from "../lib/socket";
import { cn } from "../lib/utils";
import { ReportModal } from "./ReportModal";

interface Message {
  id: string;
  sender: "me" | "stranger" | "system";
  text: string;
  timestamp: Date;
  reaction?: string;
  status?: "sent" | "delivered" | "read";
}

const triggerHaptic = (type: "light" | "medium" | "heavy" = "light") => {
  if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
    if (type === "light") window.navigator.vibrate(10);
    if (type === "medium") window.navigator.vibrate(30);
    if (type === "heavy") window.navigator.vibrate([30, 50, 30]);
  }
};

const formatTime = (date?: Date) => {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(date));
};

interface ChatRoomProps {
  onBack: () => void;
  onOpenPremium: () => void;
  onlineCount: number;
}

export function ChatRoom({ onBack, onOpenPremium, onlineCount }: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [status, setStatus] = useState<"connecting" | "waiting" | "connected">("connecting");
  const [strangerTyping, setStrangerTyping] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, strangerTyping]);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    const onConnect = () => {
      setStatus("waiting");
      socket.emit("find_stranger");
    };

    const onChatStart = () => {
      triggerHaptic("heavy");
      setStatus("connected");
      setMessages([{
        id: crypto.randomUUID(),
        sender: "system",
        text: "You're connected! Say hi.",
        timestamp: new Date()
      }]);
    };

    const onReceiveMessage = (msgObj: { id: string, text: string }) => {
      triggerHaptic("medium");
      setStrangerTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: msgObj.id, sender: "stranger", text: msgObj.text, timestamp: new Date() }
      ]);
      // Acknowledge read delayed lightly for realism
      setTimeout(() => socket.emit("message_read"), 200);
    };

    const onStrangerDisconnected = () => {
      setStatus("waiting");
      setStrangerTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), sender: "system", text: "The other person disconnected.", timestamp: new Date() }
      ]);
      triggerHaptic("light");
    };

    const onStrangerTyping = (isTyping: boolean) => {
      setStrangerTyping(isTyping);
    };

    const onMessageRead = () => {
      setMessages((prev) => prev.map(m => m.sender === "me" ? { ...m, status: "read" } : m));
    };

    const onMessageReact = (data: { id: string, reaction: string }) => {
      triggerHaptic("heavy");
      setMessages((prev) => prev.map(m => 
        m.id === data.id ? { ...m, reaction: data.reaction } : m
      ));
    };

    socket.on("connect", onConnect);
    socket.on("chat_start", onChatStart);
    socket.on("receive_message", onReceiveMessage);
    socket.on("stranger_disconnected", onStrangerDisconnected);
    socket.on("stranger_typing", onStrangerTyping);
    socket.on("message_read", onMessageRead);
    socket.on("message_react", onMessageReact);
    
    // Fallback if already connected
    if (socket.connected) {
      setStatus("waiting");
      socket.emit("find_stranger");
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("chat_start", onChatStart);
      socket.off("receive_message", onReceiveMessage);
      socket.off("stranger_disconnected", onStrangerDisconnected);
      socket.off("stranger_typing", onStrangerTyping);
      socket.off("message_read", onMessageRead);
      socket.off("message_react", onMessageReact);
      socket.emit("skip"); 
      socket.disconnect();
    };
  }, []);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleSkip();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status]);

  const handleSkip = () => {
    if (status === "waiting") return;
    socket.emit("skip");
    setStatus("waiting");
    setStrangerTyping(false);
    setMessages([{
      id: crypto.randomUUID(),
      sender: "system",
      text: "Looking for someone else...",
      timestamp: new Date()
    }]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleSend = (e?: FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || status !== "connected") return;

    const text = inputValue.trim();
    const messageId = crypto.randomUUID();
    
    socket.emit("send_message", { id: messageId, text });
    socket.emit("typing", false);
    
    setMessages((prev) => [
      ...prev,
      { id: messageId, sender: "me", text, timestamp: new Date(), status: "sent" }
    ]);
    setInputValue("");
    triggerHaptic("medium");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  const handleDoubleTap = (messageId: string, sender: "me" | "stranger" | "system") => {
    if (sender === "system") return;
    triggerHaptic("heavy");
    const reaction = "❤️";
    socket.emit("message_react", { id: messageId, reaction });
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, reaction } : m));
  };

  const handleTyping = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    
    // Auto-resize textarea
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
    
    if (status === 'connected') {
      socket.emit("typing", true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing", false);
      }, 1500);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-slate-50 sm:p-6 md:p-8 overflow-hidden">
      {/* Background Ambience */}
      <div className="bg-noise" />

      {/* Main Chat App Container - Apple/Glassmorphism style */}
      <div className="flex flex-col flex-1 w-full max-w-4xl mx-auto bg-white sm:border sm:border-black/5 sm:rounded-[2.5rem] overflow-hidden sm:shadow-2xl sm:ring-1 sm:ring-black/5 relative z-10 transition-all">
        
        {/* Radar / Connecting Overlay */}
        <AnimatePresence>
          {(status === "waiting" || status === "connecting") && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/98 backdrop-blur-3xl overflow-hidden sm:rounded-[2.5rem]"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none" />
              
              <div className="relative flex items-center justify-center mb-16">
                <motion.div 
                  animate={{ scale: [1, 2.5, 4], opacity: [0.3, 0.1, 0] }} 
                  transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
                  className="absolute w-32 h-32 rounded-full bg-blue-500"
                />
                <motion.div 
                  animate={{ scale: [1, 2, 3], opacity: [0.5, 0.2, 0] }} 
                  transition={{ duration: 3, delay: 1, repeat: Infinity, ease: "easeOut" }}
                  className="absolute w-32 h-32 rounded-full bg-blue-500"
                />
                <div className="relative w-32 h-32 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-2xl shadow-blue-500/30 flex items-center justify-center z-10 border-[6px] border-white overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.3),transparent_60%)]" />
                  <Radar className="w-12 h-12 text-white animate-spin [animation-duration:3s]" />
                </div>
              </div>
              
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="flex flex-col items-center z-10"
              >
                <h2 className="text-3xl font-display font-semibold tracking-tight text-zinc-900 mb-3 text-balance text-center px-6">
                  {status === "connecting" ? "Connecting to server..." : "Finding someone right now"}
                </h2>
                <div className="flex items-center gap-2 text-zinc-500 font-medium bg-zinc-100/50 px-4 py-1.5 rounded-full border border-black/5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
                </div>
              </motion.div>

              <button 
                onClick={onBack}
                 className="absolute top-6 left-6 text-zinc-500 hover:text-zinc-900 transition-colors font-medium tracking-tight px-4 py-2 hover:bg-black/5 rounded-full"
              >
                Cancel & Exit
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="flex items-center justify-between px-6 py-5 border-b border-black/5 bg-white/80 backdrop-blur-xl z-20">
          <div className="flex items-center gap-5">
            <button 
              onClick={onBack}
              className="text-zinc-500 hover:text-zinc-900 transition-colors text-sm font-medium tracking-tight"
            >
              Exit
            </button>
            <div className="h-4 w-px bg-black/10" />
            <div className="flex items-center gap-2.5">
              <div className={cn(
                "w-2 h-2 rounded-full transition-all duration-500",
                status === "connected" ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]" : 
                status === "waiting" ? "bg-yellow-500 animate-pulse" : "bg-zinc-300"
              )} />
              <span className="text-sm font-medium text-zinc-900 tracking-tight">
                {status === "connected" ? "Stranger" : status === "waiting" ? "Searching" : "Offline"}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-700 text-xs font-semibold tracking-wide uppercase rounded-full border border-green-200/50">
              <span className="w-1.5 h-1.5 bg-green-500 animate-pulse rounded-full" />
              {onlineCount.toLocaleString()} online
            </div>
            
            <button 
              onClick={onOpenPremium}
              className="text-zinc-500 hover:text-zinc-900 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-black/5"
            >
              <Settings2 className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:block tracking-tight">Filters</span>
            </button>
            
            <button 
              onClick={handleSkip}
              className="group flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 text-white font-semibold transition-all hover:bg-zinc-800 shadow-md active:scale-95"
            >
              <span className="hidden sm:inline tracking-tight">Next</span>
              <SkipForward className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2.5} />
              <div className="hidden lg:flex items-center justify-center p-1 px-1.5 bg-white/20 rounded overflow-hidden text-[10px] text-white/80 font-mono tracking-widest leading-none ml-1">
                ESC
              </div>
            </button>
          </div>
        </header>

        {/* Messaging Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50/50 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, index) => {
              const prevMsg = messages[index - 1];
              const nextMsg = messages[index + 1];
              
              const isLast = index === messages.length - 1;
              const isMe = msg.sender === "me";
              const isSystem = msg.sender === "system";

              const isFirstInGroup = !prevMsg || prevMsg.sender !== msg.sender || prevMsg.sender === "system";
              const isLastInGroup = !nextMsg || nextMsg.sender !== msg.sender || nextMsg.sender === "system";

              if (isSystem) {
                return (
                  <motion.div 
                    key={msg.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex justify-center my-8"
                  >
                    <span className="text-xs font-medium text-zinc-500 bg-black/[0.03] backdrop-blur-md px-4 py-1.5 rounded-full border border-black/5 shadow-sm">
                      {msg.text}
                    </span>
                  </motion.div>
                );
              }

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className={cn(
                    "flex flex-col max-w-[85%] sm:max-w-[70%] group relative", 
                    isMe ? "ml-auto items-end" : "mr-auto items-start",
                    !isLastInGroup && "mb-1"
                  )}
                  onDoubleClick={() => handleDoubleTap(msg.id, msg.sender)}
                >
                  <div className={cn(
                    "relative px-4 py-2.5 sm:px-5 sm:py-3 text-[15px] leading-relaxed break-words shadow-sm tracking-tight select-text cursor-text",
                    isMe 
                      ? "bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_rgba(37,99,235,0.2)] border border-blue-500/50" 
                      : "bg-white border border-black/5 text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.02)]",
                    
                    // Dynamic Border Radiusing
                    "rounded-[1.35rem]",
                    isMe && !isFirstInGroup && "rounded-tr-[4px]",
                    isMe && !isLastInGroup && "rounded-br-[4px]",
                    !isMe && !isFirstInGroup && "rounded-tl-[4px]",
                    !isMe && !isLastInGroup && "rounded-bl-[4px]"
                  )}>
                    {msg.text}

                    {/* Timestamp & Status in bubble */}
                    <div className={cn(
                      "flex items-center gap-1 mt-0.5 select-none",
                      isMe ? "justify-end text-blue-100" : "justify-start text-zinc-400"
                    )}>
                      <span className="text-[10px] font-medium tracking-wide opacity-80">
                        {formatTime(msg.timestamp)}
                      </span>
                      {isMe && (
                        <span className="opacity-90">
                          {msg.status === "read" ? <CheckCheck className="w-[14px] h-[14px]" /> : <Check className="w-[14px] h-[14px]" />}
                        </span>
                      )}
                    </div>
                    
                    {/* Reaction Badge */}
                    <AnimatePresence>
                      {msg.reaction && (
                         <motion.div
                           initial={{ scale: 0, opacity: 0 }}
                           animate={{ scale: 1, opacity: 1 }}
                           className={cn(
                             "absolute -bottom-3 p-1.5 rounded-full bg-white border border-black/5 shadow-md flex items-center justify-center text-sm z-10",
                             isMe ? "-left-2" : "-right-2"
                           )}
                         >
                           <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                         </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  
                  {/* Tooltip hint on hover (desktop only) */}
                  <div className={cn(
                    "absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center pointer-events-none text-xs text-zinc-400",
                    isMe ? "-left-28" : "-right-28"
                  )}>
                    Double tap to <Heart className="w-3 h-3 mx-1" />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Typing Indicator */}
          {strangerTyping && (
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex mr-auto max-w-[70%] mt-4"
            >
              <div className="px-5 py-4 rounded-[1.25rem] rounded-bl-sm bg-white border border-black/5 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" />
              </div>
            </motion.div>
          )}
          <div ref={endOfMessagesRef} className="h-4" />
        </div>

        {/* Input Footer Area */}
        <div className="p-4 sm:p-6 bg-white/80 backdrop-blur-xl border-t border-black/5">
          <form 
            onSubmit={handleSend}
            className="flex items-end gap-3 relative max-w-4xl mx-auto"
          >
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={handleTyping}
              onKeyDown={handleKeyDown}
              disabled={status !== "connected"}
              rows={1}
              placeholder={status === "connected" ? "Message..." : "Waiting for connection..."}
              className="flex-1 bg-black/[0.03] border border-black/5 hover:bg-black/[0.05] focus:bg-white focus:border-black/10 focus:ring-4 focus:ring-black/5 outline-none rounded-[1.5rem] px-6 py-4 text-[15px] tracking-tight transition-all disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-zinc-400 text-zinc-900 shadow-inner resize-none overflow-hidden min-h-[56px] max-h-[150px]"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || status !== "connected"}
              className="mb-1 p-3 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-100 disabled:text-zinc-400 text-white rounded-full transition-colors flex items-center justify-center shadow-md active:scale-95 shrink-0"
            >
              <Send className="w-5 h-5 ml-0.5" strokeWidth={2.5} />
            </button>
          </form>
          
          <div className="flex items-center justify-between sm:justify-center px-2 sm:px-0 sm:gap-6 mt-4 text-[11px] text-zinc-500 select-none tracking-wide font-medium">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-zinc-400" /> Private and secure
            </span>
            <button 
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="flex items-center gap-1.5 hover:text-red-500 transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5" /> Report 
            </button>
          </div>
        </div>
      </div>

      <ReportModal 
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        onReport={() => {
          handleSkip(); // optionally skip when reported
        }}
      />
    </div>
  );
}
