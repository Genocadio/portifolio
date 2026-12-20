"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Bot, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generateResponse } from "@/components/ragChat";

type Message = {
  id: number;
  text: string;
  sender: "user" | "agent";
  time: string;
};

const SUGGESTIONS = [
  "What are your main skills?",
  "Tell me about your projects",
  "How can I contact you?",
];

function now() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatApp({ name }: { name: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: `Hi! I'm the AI assistant for ${name}. Ask me about skills, projects, or experience.`,
      sender: "agent",
      time: now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text: string) => {
    const query = text.trim();
    if (!query || sending) return;
    setError("");
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), text: query, sender: "user", time: now() },
    ]);
    setInput("");
    setSending(true);
    try {
      const reply = await generateResponse(query);
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, text: reply, sender: "agent", time: now() },
      ]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-2">
        <span className="relative grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary">
          <Bot aria-hidden="true" className="h-4 w-4" />
          <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold">AI assistant</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground">
            answers from this portfolio
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message) => (
          <div
            className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
            key={message.id}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                message.sender === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground"
              }`}
            >
              <p className="whitespace-pre-wrap leading-6">{message.text}</p>
              <p className="mt-1 font-mono text-[10px] opacity-60">{message.time}</p>
            </div>
          </div>
        ))}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((suggestion) => (
              <button
                className="rounded-full border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                key={suggestion}
                onClick={() => void send(suggestion)}
                type="button"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        {sending && (
          <p className="font-mono text-xs text-muted-foreground" role="status">
            Thinking…
          </p>
        )}
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form className="flex gap-2 border-t p-3" onSubmit={onSubmit}>
        <Input
          aria-label="Message"
          disabled={sending}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type a message..."
          value={input}
        />
        <Button
          aria-label="Send message"
          disabled={sending || !input.trim()}
          size="icon"
          type="submit"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
