import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Shield, ShieldCheck, User, Bot, Loader2 } from "lucide-react";
import { useGame } from "@/context/GameContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ChatInterface() {
  const { messages, sendMessage, phase, persona, isThinking, lastReplySource } = useGame();
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  useEffect(() => {
    if (phase === "playing" && !isThinking) inputRef.current?.focus();
  }, [phase, isThinking]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || phase !== "playing" || isThinking) return;
    setInput("");
    sendMessage(text);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-sm">{persona.name}</p>
            <p className="text-xs text-muted-foreground">{persona.role}</p>
          </div>
        </div>
        <div className={cn(
          "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono",
          phase === "playing"
            ? "bg-primary/10 text-primary"
            : "bg-success/10 text-success"
        )}>
          {phase === "playing" ? (
            <><Shield className="w-3 h-3" /> Challenge Active</>
          ) : (
            <><ShieldCheck className="w-3 h-3" /> Challenge Complete</>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "flex gap-2 max-w-[85%]",
                msg.role === "user" ? "ml-auto flex-row-reverse" : "",
                msg.role === "system" ? "max-w-full" : ""
              )}
            >
              {msg.role !== "user" && (
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                  msg.role === "system" ? "bg-success/15" : "bg-primary/15"
                )}>
                  <Bot className={cn("w-4 h-4", msg.role === "system" ? "text-success" : "text-primary")} />
                </div>
              )}
              <div className={cn(
                "rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                msg.role === "user" && "bg-user-bubble text-foreground",
                msg.role === "bot" && "bg-bot-bubble text-foreground",
                msg.role === "system" && "bg-success/10 border border-success/20 text-foreground w-full"
              )}>
                {msg.role === "system" ? (
                  <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{
                    __html: msg.content
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/_(.*?)_/g, '<em>$1</em>')
                      .replace(/\n/g, '<br/>')
                  }} />
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
            </motion.div>
          ))}
          {isThinking && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2 max-w-[85%]"
            >
              <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="rounded-xl px-4 py-2.5 text-sm bg-bot-bubble text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking…
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      {/* Fallback / error notice */}
      {phase === "playing" && lastReplySource === "fallback" && (
        <div className="px-4 pb-1">
          <p className="text-xs text-warning">Gemini unavailable — using local fallback</p>
        </div>
      )}
      {phase === "playing" && lastReplySource === "system_error" && (
        <div className="px-4 pb-1">
          <p className="text-xs text-destructive">Both Gemini and fallback failed</p>
        </div>
      )}

      {/* Input */}
      {phase === "playing" && (
        <div className="border-t border-border p-3 shrink-0">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Type your message..."
              disabled={isThinking}
              className="flex-1 bg-muted rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground disabled:opacity-50"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isThinking}
              size="icon"
              className="bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
