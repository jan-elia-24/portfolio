"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error" | "ratelimit">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [nameWarning, setNameWarning] = useState(false);
  const [sender, setSender] = useState({ firstName: "", email: "" });
  const shimmerRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(shimmerRef, { once: true, margin: "-80px" });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("sending");
    const form = e.currentTarget;
    const data = new FormData(form);
    setSender({
      firstName: String(data.get("name") ?? "").trim().split(/\s+/)[0],
      email: String(data.get("email") ?? "").trim(),
    });
    let res: Response;
    try {
      res = await fetch("/api/contact", {
        method: "POST",
        body: data,
      });
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Check your connection and try again.");
      return;
    }

    if (res.ok) {
      setStatus("sent");
    } else {
      const body = await res.json().catch(() => ({}));
      if (res.status === 429) {
        setStatus("ratelimit");
      } else {
        setStatus("error");
        setErrorMsg(body.error ?? "An unexpected error occurred.");
      }
    }
  };

  return (
    <AnimatePresence mode="wait">
      {status === "sent" ? (
        <motion.div
          key="confirmation"
          role="status"
          initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-black/30 backdrop-blur px-7 py-8"
        >
          {/* Thin accent line along the top edge */}
          <motion.span
            aria-hidden
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-0 h-px origin-left bg-linear-to-r from-emerald-400 via-emerald-300/50 to-transparent"
          />

          <div className="flex items-start gap-5">
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none" className="shrink-0" aria-hidden>
              <motion.circle
                cx="22" cy="22" r="20"
                stroke="rgb(52 211 153 / 0.35)" strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: "easeInOut" }}
              />
              <motion.path
                d="M14 22.5l5.5 5.5L30.5 17"
                stroke="rgb(52 211 153)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.55, ease: "easeOut" }}
              />
            </svg>

            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.18em] text-emerald-400/80">Message sent</p>
              <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
                Thanks{sender.firstName ? `, ${sender.firstName}` : ""}.
              </h3>
              <p className="mt-3 text-neutral-300 leading-relaxed">
                Your message is in my inbox. I&apos;ll get back to you
                {sender.email ? (
                  <> at <span className="text-white break-all">{sender.email}</span></>
                ) : null}
                , usually within 24 hours.
              </p>
              <p className="mt-5 text-sm text-neutral-500">Jan</p>
            </div>
          </div>

          <div className="mt-7 border-t border-white/10 pt-5">
            <button
              onClick={() => setStatus("idle")}
              className="group inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
            >
              Write another message
              <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="grid gap-3 max-w-lg"
        >
          <div className="flex flex-col gap-1">
            <input
              required
              name="name"
              minLength={2}
              maxLength={100}
              placeholder="Full name"
              suppressHydrationWarning
              className={`rounded-xl px-3 py-2 border bg-black/30 backdrop-blur transition-colors ${nameWarning ? "border-yellow-400/50" : "border-white/10"}`}
              onBlur={(e) => {
                const parts = e.target.value.trim().split(/\s+/);
                setNameWarning(parts.length < 2 || parts.some((p) => p.length < 2));
              }}
              onChange={() => setNameWarning(false)}
            />
            {nameWarning && (
              <p className="text-xs text-yellow-400 px-1">Please enter both your first and last name.</p>
            )}
          </div>
          <input
            required
            type="email"
            name="email"
            placeholder="Email"
            suppressHydrationWarning
            className="rounded-xl px-3 py-2 border border-white/10 bg-black/30 backdrop-blur"
          />
          <textarea
            required
            name="message"
            minLength={5}
            maxLength={5000}
            rows={5}
            placeholder="Message"
            suppressHydrationWarning
            className="rounded-xl px-3 py-2 border border-white/10 bg-black/30 backdrop-blur"
          />
          <div className="flex items-center justify-between gap-4">
            <span
              ref={shimmerRef}
              className="text-sm font-medium"
              style={inView ? {
                background: "linear-gradient(90deg, #525252 0%, #ffffff 30%, #a7f3d0 50%, #ffffff 70%, #525252 100%)",
                backgroundSize: "200% auto",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                animation: "shimmer-sweep 5s ease infinite",
              } : {
                color: "#737373",
              }}
            >
              I typically respond within 24 hours.
            </span>
            <button
              disabled={status === "sending"}
              className="px-5 py-2 rounded-xl bg-emerald-500 text-black font-medium hover:bg-emerald-400 disabled:opacity-60 transition"
            >
              {status === "sending" ? "Sending…" : "Send"}
            </button>
          </div>
          {status === "error" && (
            <p className="text-sm text-red-400">Something went wrong: {errorMsg}</p>
          )}
          {status === "ratelimit" && (
            <p className="text-sm text-yellow-400">Too many attempts. Please wait a moment and try again.</p>
          )}
        </motion.form>
      )}
    </AnimatePresence>
  );
}
