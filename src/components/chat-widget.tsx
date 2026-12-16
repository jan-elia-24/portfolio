"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

type Message = { role: "user" | "assistant"; content: string };

const STORAGE_KEY = "chat-messages";
const GREETING: Message = {
  role: "assistant",
  content: "Hi! I'm Jan's assistant. Ask me anything about his background, skills, or projects.",
};
const SUGGESTIONS = [
  "What projects has Jan built?",
  "Is Jan available for work?",
  "What's his tech stack?",
  "Vem är Jan?",
];
const ERRORS: Record<number, string> = {
  429: "You've reached the message limit. Please try again in a while, or use the contact form.",
  400: "That message couldn't be sent. Try a shorter question.",
};
const GENERIC_ERROR = "Something went wrong. Please try again.";

// Minimal inline markdown: [text](url) links and **bold**. Only site paths and https URLs become links.
function renderInline(text: string, onNavigate: () => void): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [raw, label, href, bold] = match;
    const key = match.index;
    if (bold) {
      parts.push(<strong key={key}>{bold}</strong>);
    } else if (href.startsWith("/")) {
      parts.push(<Link key={key} href={href} onClick={onNavigate} className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">{label}</Link>);
    } else if (href.startsWith("https://")) {
      parts.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">{label}</a>);
    } else {
      parts.push(raw);
    }
    last = match.index + raw.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Restore conversation across page navigations / reloads in this tab
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    if (loading) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages, loading]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || loading) return;

    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    const setReply = (content: string) =>
      setMessages([...next, { role: "assistant", content }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI-only; don't send it to the model
        body: JSON.stringify({ messages: next.filter((m) => m.content !== GREETING.content) }),
      });

      if (!res.ok || !res.body) {
        setReply(ERRORS[res.status] ?? GENERIC_ERROR);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setReply(reply);
      }
      if (!reply.trim()) setReply(GENERIC_ERROR);
    } catch {
      setReply(GENERIC_ERROR);
    } finally {
      setLoading(false);
    }
  };

  // The panel covers the page on mobile, so close it when following a site link there
  const closeOnMobile = () => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  };

  const streaming = loading && messages[messages.length - 1]?.role === "assistant";
  const showSuggestions = messages.length === 1 && !loading;

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
        className={`fixed bottom-6 right-6 z-[60] w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all duration-200 hover:scale-110 active:scale-95 ${open ? "hidden sm:flex" : "flex"}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </motion.span>
          ) : (
            <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Chat panel — full screen on mobile, floating panel from sm up */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-panel"
            role="dialog"
            aria-label="Jan's Assistant"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-0 sm:inset-auto sm:bottom-22 sm:right-6 z-[60] w-full sm:w-[360px] h-[100dvh] sm:h-auto sm:max-h-[520px] flex flex-col sm:rounded-2xl border border-white/10 bg-neutral-950/95 backdrop-blur-xl shadow-2xl overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:p-0"
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/10 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
              <span className="text-sm font-medium flex-1">Jan's Assistant</span>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="sm:hidden p-1 text-neutral-400 hover:text-white"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-sm"
              aria-live="polite"
              aria-busy={loading}
            >
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] px-3 py-2 rounded-xl leading-relaxed whitespace-pre-wrap break-words ${
                    m.role === "user"
                      ? "bg-emerald-500 text-black font-medium"
                      : "bg-white/5 border border-white/10 text-neutral-200"
                  }`}>
                    {m.role === "assistant" ? renderInline(m.content, closeOnMobile) : m.content}
                  </div>
                </div>
              ))}

              {showSuggestions && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-xs px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {loading && !streaming && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/10 px-3 py-2 rounded-xl flex gap-1 items-center" aria-label="Assistant is typing">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="px-3 py-3 border-t border-white/10 shrink-0 flex gap-2"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything..."
                aria-label="Message"
                maxLength={500}
                className="flex-1 rounded-xl px-3 py-2 text-base sm:text-sm bg-white/5 border border-white/10 focus:outline-none focus:border-emerald-400/50 placeholder:text-neutral-500 transition-colors"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!input.trim() || loading}
                className="px-3 py-2 rounded-xl bg-emerald-500 disabled:opacity-40 text-black transition-all duration-200 hover:bg-emerald-400 hover:scale-105 hover:shadow-[0_0_24px_rgba(16,185,129,0.35)] active:scale-95"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
