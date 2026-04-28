import { useState, useEffect, useRef } from "react";
import {
  Send, Trash2, Bot, User, Sparkles, Lock,
} from "lucide-react";
import { auth } from "../../lib/auth";
import { api, API_URL } from "../../lib/api";
import { clsx } from "clsx";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface ScanAskAIChatProps {
  scanId: string;
  scanComplete: boolean;
  /** Fetch suggested prompts when this tab is active */
  loadSuggested: boolean;
}

export function ScanAskAIChat({
  scanId,
  scanComplete,
  loadSuggested,
}: ScanAskAIChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [currentAI, setCurrentAI] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (
      loadSuggested &&
      scanComplete &&
      messages.length === 0
    ) {
      api.get(`/scans/${scanId}/chat/suggested`)
        .then(r => setSuggested(r.data.prompts || []))
        .catch(() => {});
    }
  }, [
    loadSuggested, scanComplete, scanId, messages.length,
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, currentAI]);

  const makeId = () => {
    if (typeof crypto !== "undefined" &&
        "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random()
      .toString(36).slice(2, 10)}`;
  };

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || !scanComplete || loading || streaming) {
      return;
    }

    setInput("");
    setMessages(prev => [...prev, {
      id: makeId(),
      role: "user",
      content: msg,
      timestamp: new Date(),
    }]);
    setLoading(true);
    setCurrentAI("");

    try {
      // Same-origin as the SPA (Vite `/api` proxy) so HttpOnly
      // `ss_access_token` is sent — axios already uses `/api/v1`.
      const url = `/api/v1/scans/${scanId}/chat/stream?message=${encodeURIComponent(msg)}`;

      const resp = await fetch(url, {
        credentials: "include",
        headers: { 
          "Accept": "text/event-stream",
          "Authorization": `Bearer ${auth.getToken()}`
        },
      });

      if (!resp.ok || !resp.body) {
        throw new Error("Stream failed");
      }

      setLoading(false);
      setStreaming(true);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let data: {
            token?: string;
            done?: boolean;
            error?: string;
          };
          try {
            data = JSON.parse(line.slice(6));
          } catch {
            continue;
          }
          if (data.error) {
            throw new Error(data.error);
          }
          if (data.token) {
            accumulated += data.token;
            setCurrentAI(accumulated);
          }
          if (data.done) {
            if (accumulated) {
              setMessages(prev => [...prev, {
                id: makeId(),
                role: "assistant",
                content: accumulated,
                timestamp: new Date(),
              }]);
            }
            setCurrentAI("");
            setStreaming(false);
            return;
          }
        }
      }
    } catch {
      try {
        const { data } = await api.post(
          `/scans/${scanId}/chat`,
          { message: msg },
        );
        setMessages(prev => [...prev, {
          id: makeId(),
          role: "assistant",
          content: data.reply,
          timestamp: new Date(),
        }]);
      } catch {
        setMessages(prev => [...prev, {
          id: makeId(),
          role: "assistant",
          content:
            "AI is temporarily unavailable. " +
            "Please try again in a moment.",
          timestamp: new Date(),
        }]);
      }
    } finally {
      setLoading(false);
      setStreaming(false);
      setCurrentAI("");
    }
  };

  const clearChat = async () => {
    await api.delete(
      `/scans/${scanId}/chat`
    ).catch(() => {});
    setMessages([]);
    setSuggested([]);
    api.get(`/scans/${scanId}/chat/suggested`)
      .then(r => setSuggested(r.data.prompts || []))
      .catch(() => {});
  };

  if (!scanComplete) {
    return (
      <div className="flex flex-col items-center justify-center
                      min-h-[420px] px-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface
                        border border-[rgba(255,255,255,0.08)]
                        flex items-center justify-center mb-4">
          <Lock className="w-7 h-7 text-muted" />
        </div>
        <h4 className="font-head font-semibold text-text mb-1">
          Ask AI unlocks when your scan completes
        </h4>
        <p className="text-sm text-muted max-w-md">
          You will be able to ask questions about findings,
          fixes, and executive summaries using the scan
          context powered by ShieldSentinel AI.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[520px] max-h-[min(720px,calc(100vh-14rem))]">
      <header className="flex items-center justify-between
                         px-5 py-4 border-b
                         border-[rgba(255,255,255,0.06)]
                         bg-surface/40 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-accent/15
                          border border-accent/25
                          flex items-center justify-center
                          shrink-0">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div className="min-w-0">
            <p className="font-head font-semibold text-text
                         text-sm sm:text-base">
              Ask AI
            </p>
            <p className="text-[11px] sm:text-xs text-muted
                          truncate">
              ShieldSentinel Intelligence
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs
                       text-muted hover:text-danger
                       px-2.5 py-1.5 rounded-lg
                       border border-transparent
                       hover:border-danger/20
                       transition-colors shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4
                      space-y-4 min-h-0">
        {messages.length === 0 && suggested.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-wider
                          text-dim font-medium mb-2">
              Suggested questions
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {suggested.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="text-left text-sm text-muted
                             bg-surface/60 hover:bg-surface
                             border border-[rgba(255,255,255,0.06)]
                             hover:border-accent/35
                             rounded-xl px-3.5 py-2.5
                             transition-colors leading-snug"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div
            key={msg.id}
            className={clsx(
              "flex gap-3",
              msg.role === "user"
                ? "flex-row-reverse"
                : "flex-row",
            )}
          >
            <div className={clsx(
              "w-8 h-8 rounded-full flex-shrink-0",
              "flex items-center justify-center",
              msg.role === "user"
                ? "bg-accent/20 ring-1 ring-accent/30"
                : "bg-surface ring-1 ring-white/10",
            )}>
              {msg.role === "user"
                ? <User className="w-4 h-4 text-accent" />
                : <Bot className="w-4 h-4 text-muted" />}
            </div>
            <div className={clsx(
              "max-w-[min(100%,42rem)] rounded-2xl px-4 py-2.5",
              "text-sm leading-relaxed",
              msg.role === "user"
                ? "bg-accent/12 text-text"
                : "bg-surface/80 text-text border border-[rgba(255,255,255,0.05)]",
            )}>
              {msg.role === "assistant" ? (
                <ReactMarkdown
                  className="prose prose-invert prose-sm
                             max-w-none prose-p:my-2
                             prose-headings:my-2
                             prose-pre:bg-black/40
                             prose-pre:border prose-pre:border-white/10"
                >
                  {msg.content}
                </ReactMarkdown>
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>
          </div>
        ))}

        {(loading || streaming) && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-surface
                            ring-1 ring-white/10 flex-shrink-0
                            flex items-center justify-center">
              <Bot className="w-4 h-4 text-muted" />
            </div>
            <div className="max-w-[min(100%,42rem)] bg-surface/80
                            border border-[rgba(255,255,255,0.05)]
                            rounded-2xl px-4 py-2.5 text-sm">
              {currentAI ? (
                <ReactMarkdown
                  className="prose prose-invert prose-sm
                             max-w-none prose-p:my-2
                             prose-headings:my-2"
                >
                  {currentAI}
                </ReactMarkdown>
              ) : (
                <div className="flex gap-1.5 py-0.5">
                  {[0, 1, 2].map(i => (
                    <div
                      key={i}
                      className="w-2 h-2 bg-muted/80 rounded-full
                                 animate-bounce"
                      style={{
                        animationDelay: `${i * 0.12}s`,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="border-t border-[rgba(255,255,255,0.06)]
                      p-4 bg-surface/30 shrink-0">
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={2}
            placeholder="Ask about findings, fixes, or get an executive summary…"
            className="flex-1 min-h-[44px] max-h-32 resize-y
                       bg-surface
                       border border-[rgba(255,255,255,0.08)]
                       rounded-xl px-3.5 py-2.5 text-sm text-text
                       placeholder:text-dim outline-none
                       focus:border-accent/60 focus:ring-1
                       focus:ring-accent/20 transition-shadow
                       disabled:opacity-50"
            disabled={loading || streaming}
          />
          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={
              !input.trim() ||
              loading || streaming
            }
            className="h-11 w-11 mb-0.5 bg-accent rounded-xl
                       flex items-center justify-center
                       disabled:opacity-45
                       disabled:cursor-not-allowed
                       hover:opacity-95 transition-opacity
                       shrink-0"
            title="Send"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
        <p className="text-[10px] text-dim mt-2 px-0.5">
          Enter to send · Shift+Enter for newline
        </p>
      </div>
    </div>
  );
}
