import {
  useState, useEffect, useRef, useCallback,
  type ComponentPropsWithoutRef,
  type PointerEventHandler,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Shield, File, Folder, FolderOpen,
  Bot, Search, CheckCircle, Send, X, Wrench, Download, GripVertical,
} from "lucide-react";
import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";
import Editor from "@monaco-editor/react";
import { api, API_URL } from "../../lib/api";

loader.config({ monaco });
import { clsx } from "clsx";
import { SeverityBadge } from "../../components/ui/Badge";
import ReactMarkdown from "react-markdown";
import toast from "react-hot-toast";

interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  extension?: string;
}

interface Finding {
  id: string;
  vuln_type: string;
  severity: string;
  line_number?: number;
  description?: string;
  quick_fix?: string;
  ai_fix?: any;
  attack_worked: boolean;
}

interface Annotation {
  id: string;
  line: number;
  column?: number;
  type: string;
  vuln_type: string;
  severity: string;
  message: string;
  quick_fix?: string;
  /** Scan Finding.id when the popup was opened from the findings list */
  sourceFindingId?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface IDESession {
  id: string;
  status: string;
  repo_name: string;
  security_score: number;
  total_findings: number;
  file_tree: FileNode[];
  file_scores: Record<string, number>;
  languages_detected: string[];
  scan?: any;
}

const PageLoader = () => (
  <div className="h-full flex items-center justify-center bg-bg">
    <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
  </div>
);

function buildAnnotationFromFinding(f: Finding, line: number): Annotation {
  return {
    id: f.id,
    line,
    type: "finding",
    vuln_type: f.vuln_type,
    severity: f.severity,
    message: f.description || f.vuln_type,
    quick_fix: f.quick_fix,
    sourceFindingId: f.id,
  };
}

/** Match API finding keys to workspace paths (zip prefix vs. tree, etc.). */
function resolveFindingsFileKey(
  byFile: Record<string, Finding[]>,
  path: string
): string | null {
  if (!path) return null;
  if (byFile[path]) return path;
  const keys = Object.keys(byFile);
  for (const k of keys) {
    if (k.endsWith(`/${path}`) || path.endsWith(`/${k}`) || k.endsWith(path) || path.endsWith(k)) {
      return k;
    }
  }
  const base = path.replace(/^.*\//, "");
  if (!base) return null;
  const byBase = keys.filter((k) => k === base || k.endsWith(`/${base}`));
  if (byBase.length === 1) return byBase[0];
  return null;
}

const IDE_FINDING_CARD_W = 320;
const IDE_FINDING_CARD_H = 420;

function QuickFixWidget({
  annotation, onApply, onAskAI, onDismiss, currentFile, isFixing,
  onDragHandlePointerDown,
}: {
  annotation: Annotation;
  onApply: (annotation: Annotation) => void;
  onAskAI: (annotation: Annotation) => void;
  onDismiss: () => void;
  onDragHandlePointerDown: PointerEventHandler<HTMLDivElement>;
  currentFile: string | null;
  isFixing?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 10 }}
      className="w-80 max-w-[min(100vw-1rem,20rem)] bg-card border border-white/10 rounded-xl shadow-2xl overflow-hidden pointer-events-auto"
    >
      <div className="border-b border-white/5 flex items-stretch justify-between bg-white/[0.02]">
        <div
          role="toolbar"
          aria-label="Move finding card"
          onPointerDown={onDragHandlePointerDown}
          className="flex min-w-0 flex-1 cursor-grab select-none items-center gap-2 px-3 py-2.5 active:cursor-grabbing touch-none"
        >
          <GripVertical className="h-4 w-4 shrink-0 text-dim" aria-hidden />
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-text">Security Finding</span>
            <p className="text-[9px] text-dim normal-case">Drag header to move</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          onPointerDown={(e) => e.stopPropagation()}
          className="shrink-0 px-3 text-dim hover:text-text"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="p-4 space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-semibold text-text">{annotation.vuln_type}</h4>
            <SeverityBadge severity={annotation.severity as any} className="text-[10px]" />
          </div>
          <p className="text-xs text-muted leading-relaxed">{annotation.message}</p>
          <p className="text-[10px] text-dim mt-2 font-mono">
            {currentFile || "No file selected"}:{annotation.line}
          </p>
        </div>

        <div className="p-3 bg-accent/5 rounded-lg border border-accent/20">
          <h5 className="text-[10px] uppercase font-bold text-accent mb-2 flex items-center gap-1.5">
            <Bot className="w-3.5 h-3.5" /> AI Assistant Actions
          </h5>
          {annotation.quick_fix && (
            <pre className="text-[10px] font-mono text-text max-h-32 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words bg-black/40 p-2 rounded border border-white/5 mb-2">
              {annotation.quick_fix}
            </pre>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAskAI(annotation)}
              className="py-1.5 bg-white/10 hover:bg-white/15 text-text text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-2"
            >
              <Bot className="w-3.5 h-3.5" /> Ask AI
            </button>
            <button
              type="button"
              disabled={isFixing}
              onClick={() => onApply(annotation)}
              className="py-1.5 bg-accent hover:bg-accent-hover text-white text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Wrench className="w-3.5 h-3.5" /> {isFixing ? "Fixing…" : "Fix with AI"}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const chatMarkdownComponents = {
  pre({ children, ...props }: ComponentPropsWithoutRef<"pre">) {
    return (
      <pre
        {...props}
        className="max-h-48 overflow-auto rounded-lg border border-white/10 bg-black/50 p-2.5 text-[11px] leading-relaxed my-2"
      >
        {children}
      </pre>
    );
  },
  code({ className, children, ...props }: ComponentPropsWithoutRef<"code">) {
    const isBlock = className?.includes("language-");
    if (isBlock) {
      return (
        <code {...props} className={clsx(className, "font-mono text-[11px]")}>
          {children}
        </code>
      );
    }
    return (
      <code
        {...props}
        className="rounded bg-black/40 px-1 py-0.5 font-mono text-[11px] text-accent/90 break-all"
      >
        {children}
      </code>
    );
  },
};

function AgentPanel({
  session, findings, onFindingClick,
  currentFile, currentLine, progressEvents, chatMessages, onSendMessage,
  onChatApplyLine, chatApplyLoading,
  tab, onTabChange,
}: {
  session: IDESession;
  findings: Record<string, Finding[]>;
  onFindingClick: (path: string, line: number, findingId: string) => void;
  currentFile: string | null;
  currentLine: number | null;
  progressEvents: string[];
  chatMessages: ChatMessage[];
  onSendMessage: (message: string) => Promise<void>;
  onChatApplyLine: (instruction: string) => Promise<void>;
  chatApplyLoading?: boolean;
  tab: "agent" | "findings" | "chat";
  onTabChange: (tab: "agent" | "findings" | "chat") => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [findingsQuery, setFindingsQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSend = async () => {
    if (!prompt.trim()) return;
    const message = prompt;
    setPrompt("");
    await onSendMessage(message);
  };

  const allFindings = Object.entries(findings)
    .flatMap(([fp, fs]) =>
      fs
        .filter(f => f.line_number != null && f.line_number > 0)
        .map(f => ({ ...f, file_path: fp })),
    )
    .sort((a, b) => {
      if (a.attack_worked !== b.attack_worked) {
        return a.attack_worked ? -1 : 1;
      }
      const order = { critical: 0, high: 1, medium: 2, low: 3 };
      return (order[a.severity as keyof typeof order] ?? 4) - (order[b.severity as keyof typeof order] ?? 4);
    });

  const SEVERITY_COLORS: Record<string, string> = {
    critical: "#ef4444",
    high: "#f97316",
    medium: "#eab308",
    low: "#3b82f6",
  };

  const filteredFindings = allFindings.filter((f) => {
    const q = findingsQuery.trim().toLowerCase();
    const matchesQuery = !q
      || f.vuln_type.toLowerCase().includes(q)
      || ((f as any).file_path || "").toLowerCase().includes(q)
      || (f.description || "").toLowerCase().includes(q);
    const matchesSeverity = severityFilter === "all" || f.severity === severityFilter;
    return matchesQuery && matchesSeverity;
  });

  return (
    <div className="h-full min-h-0 flex flex-col border-r border-border bg-surface">
      <div className="shrink-0 flex p-1.5 bg-black/5 m-2 mb-0 rounded-xl gap-1 border border-border">
        {[["agent", "🤖 Agent"], ["findings", "🔍 Findings"], ["chat", "💬 Chat"]].map(([id, label]) => (
          <button
            key={id}
            onClick={() => onTabChange(id as any)}
            className={clsx(
              "flex-1 py-2 text-[10px] font-bold rounded-lg transition-all uppercase tracking-wider",
              tab === id 
                ? "bg-accent text-white shadow-lg shadow-accent/20" 
                : "text-muted hover:text-text hover:bg-black/5"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "agent" && (
          <div className="custom-scrollbar flex-1 overflow-y-auto">
          <div className="p-4 space-y-4 animate-fade-in text-center flex flex-col h-full justify-center min-h-[200px]">
            {session.status !== "ready" ? (
              <div className="space-y-4">
                <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-medium text-text">
                  {session.status === "cloning" ? "Cloning repository..." : "Scanning code..."}
                </p>
                <div className="bg-[#0a0a0a] rounded-xl p-2 max-h-48 overflow-y-auto font-mono text-[10px] leading-relaxed space-y-0.5 text-left">
                  {progressEvents.length === 0 ? (
                    <p className="text-dim italic">Waiting for environment details...</p>
                  ) : (
                    progressEvents.map((ev, i) => (
                      <p key={i} className="text-green-400 opacity-80">{ev}</p>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="py-8">
                <Bot className="w-16 h-16 text-dim mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-bold text-text mb-2">Shield Sentinel AI</h3>
                <p className="text-sm text-muted px-4">I've analyzed your code. Select a finding or use the chat to ask questions.</p>
                
                <div className="grid grid-cols-2 gap-2 p-4 mt-6">
                  {[["Findings", session.total_findings, "#ef4444"], ["Files", Object.keys(findings).length, "#6366f1"]].map(([label, val, color]) => (
                    <div key={label as string} className="bg-black/20 p-3 rounded-xl border border-white/5">
                      <p className="text-xl font-bold font-mono" style={{ color: color as string }}>{val as number}</p>
                      <p className="text-[10px] text-muted uppercase tracking-tighter">{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          </div>
        )}

        {tab === "findings" && (
          <div className="custom-scrollbar flex-1 overflow-y-auto p-2 space-y-2 animate-fade-in">
            <div className="space-y-2 p-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                <input
                  value={findingsQuery}
                  onChange={(e) => setFindingsQuery(e.target.value)}
                  placeholder="Search findings..."
                  className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 pl-8 pr-2 text-[11px] text-text focus:outline-none focus:border-accent/50"
                />
              </div>
              <div className="grid grid-cols-5 gap-1">
                {["all", "critical", "high", "medium", "low"].map((level) => (
                  <button
                    key={level}
                    onClick={() => setSeverityFilter(level)}
                    className={clsx(
                      "text-[10px] py-1 rounded-md border uppercase tracking-wider",
                      severityFilter === level ? "border-accent/50 bg-accent/20 text-text" : "border-white/10 text-muted hover:text-text"
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-dim">{filteredFindings.length} findings shown</p>
            </div>
            {allFindings.length === 0 ? (
              <div className="text-center py-10 opacity-30">
                <CheckCircle className="w-12 h-12 mx-auto mb-2" />
                <p className="text-xs">No vulnerabilities found</p>
              </div>
            ) : (
              <div className="space-y-1">
                {filteredFindings.map(f => {
                  const fp = (f as { file_path?: string }).file_path || "";
                  return (
                  <button
                    type="button"
                    key={`${fp}:${f.id}:${f.line_number ?? 0}`}
                    onClick={() => {
                      if (fp) {
                        onFindingClick(fp, f.line_number ?? 1, f.id);
                      }
                    }}
                    className={clsx(
                      "w-full text-left p-2.5 rounded-lg border border-transparent hover:border-white/10 hover:bg-white/[0.03] transition-all group",
                      currentFile === fp && currentLine === f.line_number && "bg-red-950/40 border-red-700/60 ring-1 ring-red-500/60"
                    )}
                  >
                    <div className="flex gap-2.5">
                      <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: SEVERITY_COLORS[f.severity] || "#6b7280" }} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 pr-1">
                          <p className="text-xs font-bold text-text truncate group-hover:text-accent transition-colors min-w-0">{f.vuln_type}</p>
                          {!f.attack_worked && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded border border-white/20 text-dim shrink-0" title="SAST / not exploit-tested">
                              SAST
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-dim truncate font-mono mt-0.5">
                          {fp}{f.line_number ? `:${f.line_number}` : ""}
                        </p>
                      </div>
                    </div>
                  </button>
                );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "chat" && (
          <div className="flex min-h-0 flex-1 flex-col bg-[#050508]/40 overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4 custom-scrollbar">
              {chatMessages.length === 0 && (
                <div className="h-full min-h-[120px] flex flex-col items-center justify-center opacity-20 text-center px-2">
                  <Bot className="w-12 h-12 mb-2" />
                  <p className="text-xs">Ask me something about the code or security findings.</p>
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div key={i} className={clsx("flex w-full", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={clsx(
                      "w-full max-w-[92%] rounded-2xl px-3 py-2.5 text-xs leading-relaxed break-words",
                      m.role === "user" ? "bg-accent text-white" : "bg-white/[0.08] text-text border border-white/10",
                    )}
                  >
                    <ReactMarkdown
                      className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-headings:my-2 prose-li:my-0.5 prose-ul:my-1"
                      components={chatMarkdownComponents}
                    >
                      {m.content}
                    </ReactMarkdown>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="shrink-0 border-t border-white/5 bg-black/20 p-3 pb-4">
              {currentFile && currentLine != null && (
                <button
                  type="button"
                  disabled={chatApplyLoading}
                  onClick={() => onChatApplyLine(prompt)}
                  className="mb-2 w-full py-2 rounded-lg text-[11px] font-semibold border border-accent/40 bg-accent/15 text-accent hover:bg-accent/25 disabled:opacity-50 transition-colors"
                >
                  {chatApplyLoading ? "Applying…" : `Apply AI fix to line ${currentLine} in current file`}
                </button>
              )}
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask anything, or use the button above to fix the current line…"
                  className="w-full min-h-[4.5rem] bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 pr-11 text-xs text-text focus:outline-none focus:border-accent/50 resize-y max-h-40 custom-scrollbar"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  className="absolute right-2 bottom-2.5 p-1.5 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors shadow-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FileTreeNode({
  node, depth, onSelect, selectedPath,
  fileScores, findingsByFile,
}: {
  node: FileNode;
  depth: number;
  onSelect: (path: string) => void;
  selectedPath: string | null;
  fileScores: Record<string, number>;
  findingsByFile: Record<string, any[]>;
}) {
  const [isOpen, setIsOpen] = useState(depth === 0);
  const isSelected = selectedPath === node.path;
  const hasVulnerabilities = (findingsByFile[node.path]?.length || 0) > 0;
  
  const getFileColor = (ext?: string) => {
    switch(ext) {
      case ".py": return "#34d399";
      case ".js":
      case ".ts":
      case ".jsx":
      case ".tsx": return "#60a5fa";
      case ".html": return "#f97316";
      case ".css": return "#3b82f6";
      case ".json": return "#eab308";
      default: return "#9ca3af";
    }
  };

  return (
    <div>
      <div
        className={clsx(
          "flex items-center group cursor-pointer py-1 px-2 text-[11px] border-l-2",
          isSelected ? "bg-accent/10 border-accent text-accent" : "border-transparent text-muted hover:bg-white/[0.03] hover:text-text"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => {
          if (node.type === "directory") setIsOpen(!isOpen);
          else onSelect(node.path);
        }}
      >
        <span className="mr-2 opacity-50">
          {node.type === "directory" ? (
            isOpen ? <FolderOpen className="w-3.5 h-3.5" /> : <Folder className="w-3.5 h-3.5" />
          ) : (
            <File className="w-3.5 h-3.5" style={{ color: getFileColor(node.extension) }} />
          )}
        </span>
        <span className="flex-1 truncate">{node.name}</span>
        {hasVulnerabilities && (
          <div className="w-1.5 h-1.5 rounded-full bg-danger ml-2 animate-pulse" title="Security Findings" />
        )}
      </div>

      {node.type === "directory" && isOpen && node.children && (
        <div className="animate-fade-in opacity-80 group-hover:opacity-100 transition-opacity">
          {node.children.map(child => (
            <FileTreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              onSelect={onSelect}
              selectedPath={selectedPath}
              fileScores={fileScores}
              findingsByFile={findingsByFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function IDEView() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<IDESession | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [findings, setFindings] = useState<Record<string, Finding[]>>({});
  const [activeAnnotation, setActiveAnnotation] = useState<Annotation | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState("");
  const [fileLanguage, setFileLanguage] = useState("javascript");
  const [searchQuery, setSearchQuery] = useState("");
  const [progressEvents, setProgressEvents] = useState<string[]>([]);
  const [widgetPos, setWidgetPos] = useState({ top: 48, left: 400 });
  const [currentLine, setCurrentLine] = useState<number | null>(null);
  const [agentTab, setAgentTab] = useState<"agent" | "findings" | "chat">("agent");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [fixInProgress, setFixInProgress] = useState(false);
  const [chatApplyLoading, setChatApplyLoading] = useState(false);

  const editorColumnRef = useRef<HTMLDivElement | null>(null);
  const widgetPosRef = useRef({ top: 48, left: 400 });
  const cardDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origTop: number;
    origLeft: number;
  } | null>(null);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);
  const annotationsRef = useRef<Annotation[]>([]);
  const pollRef = useRef<any>();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    annotationsRef.current = annotations;
  }, [annotations]);

  useEffect(() => {
    widgetPosRef.current = widgetPos;
  }, [widgetPos]);

  const clampCardPos = useCallback((top: number, left: number) => {
    const el = editorColumnRef.current;
    if (!el) {
      return { top, left };
    }
    const { clientWidth: cw, clientHeight: ch } = el;
    return {
      top: Math.min(
        Math.max(8, top),
        Math.max(8, ch - IDE_FINDING_CARD_H - 8),
      ),
      left: Math.min(
        Math.max(8, left),
        Math.max(8, cw - IDE_FINDING_CARD_W - 8),
      ),
    };
  }, []);

  const defaultCardTopRight = useCallback(() => {
    const el = editorColumnRef.current;
    if (!el) {
      return clampCardPos(48, 16);
    }
    const left = Math.max(8, el.clientWidth - IDE_FINDING_CARD_W - 12);
    return clampCardPos(48, left);
  }, [clampCardPos]);

  const rightAlignedLeft = useCallback(() => {
    const el = editorColumnRef.current;
    if (!el) {
      return 400;
    }
    return Math.max(8, el.clientWidth - IDE_FINDING_CARD_W - 12);
  }, []);

  const onFindingCardDragPointerDown: PointerEventHandler<HTMLDivElement> =
    useCallback(
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        const wp = widgetPosRef.current;
        const drag = {
          active: true,
          startX: e.clientX,
          startY: e.clientY,
          origTop: wp.top,
          origLeft: wp.left,
        };
        cardDragRef.current = drag;

        const onMove = (ev: PointerEvent) => {
          if (!cardDragRef.current?.active) return;
          const d = cardDragRef.current;
          setWidgetPos(
            clampCardPos(
              d.origTop + (ev.clientY - d.startY),
              d.origLeft + (ev.clientX - d.startX),
            ),
          );
        };

        const onUp = (ev: PointerEvent) => {
          if (cardDragRef.current) {
            cardDragRef.current.active = false;
          }
          try {
            (e.currentTarget as HTMLDivElement).releasePointerCapture(
              e.pointerId,
            );
          } catch {
            /* ignore */
          }
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      },
      [clampCardPos],
    );

  useEffect(() => {
    const onResize = () => {
      setWidgetPos((p) => clampCardPos(p.top, p.left));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [clampCardPos]);

  const loadSession = useCallback(async () => {
    if (!sessionId) return;
    try {
      setLoadError("");
      const { data } = await api.get(`/ide/${sessionId}`);
      setSession(data);
      if (data.status === "ready") clearInterval(pollRef.current);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        setLoadError("IDE session not found or no longer available.");
      } else {
        setLoadError("Failed to load IDE session.");
      }
      toast.error("Failed to load IDE session");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const loadFindings = useCallback(async () => {
    if (!sessionId) return;
    try {
      const { data } = await api.get(`/ide/${sessionId}/findings`);
      setFindings(data.findings_by_file || {});
    } catch {}
  }, [sessionId]);

  useEffect(() => {
    loadSession();
    loadFindings();
  }, [loadSession, loadFindings]);

  useEffect(() => {
    if (session && session.status !== "ready" && session.status !== "error") {
      pollRef.current = setInterval(() => {
        loadSession();
        loadFindings();
      }, 3000);
    }
    return () => clearInterval(pollRef.current);
  }, [session?.status, loadSession, loadFindings]);

  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const [wsConnected, setWsConnected] = useState(false);

  const connectWS = useCallback(() => {
    if (!session?.scan?.id || session.status === "ready" || wsRef.current) return;
    
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);

    const wsUrl = import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, "ws");
    const ws = new WebSocket(`${wsUrl}/ws/scan/${session.scan.id}`);
    
    let pingInterval: ReturnType<typeof setInterval>;

    ws.onopen = () => {
      setWsConnected(true);
      pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 30000);
    };

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "pong") return;

        if (data.message) {
          setProgressEvents(prev => [...prev.slice(-30), data.message]);
        }
        if (data.type === "complete" || data.type === "error") {
          loadSession();
          loadFindings();
          ws.close();
        }
      } catch {}
    };

    ws.onclose = () => {
      setWsConnected(false);
      wsRef.current = null;
      clearInterval(pingInterval);
      if (session?.status !== "ready" && session?.status !== "error") {
        reconnectTimeoutRef.current = setTimeout(connectWS, 3000);
      }
    };

    ws.onerror = () => {
      setWsConnected(false);
      ws.close();
    };

    wsRef.current = ws;
  }, [session?.scan?.id, session?.status, loadSession, loadFindings]);

  useEffect(() => {
    connectWS();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, [connectWS]);

  const loadFile = useCallback(async (path: string) => {
    if (!sessionId || !path) return undefined;
    try {
      const { data } = await api.get<{
        path: string;
        content: string;
        language: string;
        annotations?: Annotation[];
      }>(`/ide/${sessionId}/file`, {
        params: { path },
      });
      const resolvedPath = data.path || path;
      setFileContent(data.content);
      setFileLanguage(data.language);
      setSelectedFile(resolvedPath);
      setActiveAnnotation(null);
      const fileKey = resolveFindingsFileKey(findings, resolvedPath) || resolvedPath;
      const list = findings[fileKey] || findings[resolvedPath] || [];
      const merged = (data.annotations || []).map((a) => {
        const m = list.find(
          (f) => f.line_number === a.line && f.vuln_type === a.vuln_type
        );
        return m ? { ...a, sourceFindingId: m.id } : a;
      });
      setAnnotations(merged);
      return {
        path: resolvedPath,
        content: data.content,
        language: data.language,
        annotations: merged,
      };
    } catch {
      toast.error(`Could not load ${path}`);
      return undefined;
    }
  }, [sessionId, findings]);

  useEffect(() => {
    if (!selectedFile || Object.keys(findings).length === 0) return;
    setAnnotations((prev) => {
      const fileKey = resolveFindingsFileKey(findings, selectedFile) || selectedFile;
      const list = findings[fileKey] || [];
      return prev.map((a) => {
        if (a.sourceFindingId) return a;
        const m = list.find(
          (f) => f.line_number === a.line && f.vuln_type === a.vuln_type
        );
        return m ? { ...a, sourceFindingId: m.id } : a;
      });
    });
  }, [findings, selectedFile]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const lineDecorations = annotations.map(ann => ({
      range: new monaco.Range(ann.line, 1, ann.line, 999),
      options: {
        isWholeLine: true,
        className: ann.severity === "critical" || ann.severity === "high"
          ? "vuln-line-critical"
          : "vuln-line-warning",
        glyphMarginClassName: ann.severity === "critical" || ann.severity === "high"
          ? "glyph-critical"
          : "glyph-warning",
        hoverMessage: {
          value: `**${ann.vuln_type}** [${ann.severity.toUpperCase()}]\n\n${ann.message}`,
        },
      },
    }));

    const selectedLineDecoration = currentLine ? [{
      range: new monaco.Range(currentLine, 1, currentLine, 999),
      options: {
        isWholeLine: true,
        className: "vuln-line-selected",
        glyphMarginClassName: "glyph-selected",
      },
    }] : [];

    decorationsRef.current = editor.deltaDecorations(
      decorationsRef.current,
      [...lineDecorations, ...selectedLineDecoration]
    );
  }, [annotations, fileContent, currentLine]);

  const handleEditorClick = useCallback((e: any) => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    const MT = monaco.editor?.MouseTargetType;
    const t = e.target?.type;
    if (MT) {
      if (
        t !== MT.GUTTER_GLYPH_MARGIN &&
        t !== MT.GUTTER_LINE_NUMBERS &&
        t !== MT.CONTENT_TEXT
      ) {
        return;
      }
    }
    const pos = e.target?.position;
    if (!pos) return;
    const line = pos.lineNumber;
    const onLine = annotationsRef.current.filter((a) => a.line === line);
    if (onLine.length === 0) {
      setActiveAnnotation(null);
      setCurrentLine(null);
      return;
    }
    setActiveAnnotation(onLine[0]);
    setCurrentLine(line);
    const vis = editor.getScrolledVisiblePosition({ lineNumber: line, column: 1 });
    const fileBarH = 40;
    const top =
      vis?.top != null ? fileBarH + vis.top : fileBarH + Math.min(line, 80) * 19;
    setWidgetPos(clampCardPos(top, rightAlignedLeft()));
  }, [clampCardPos, rightAlignedLeft]);

  const sendChatMessage = useCallback(async (message: string) => {
    if (!sessionId || !message.trim()) return;
    const nextUserMessage: ChatMessage = { role: "user", content: message };
    setChatMessages((prev) => [...prev, nextUserMessage]);
    try {
      const { data } = await api.post(`/ide/${sessionId}/chat`, {
        message,
        current_file: selectedFile,
        current_line: currentLine,
      });
      setChatMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setChatMessages((prev) => [...prev, { role: "assistant", content: "AI unavailable. Try again." }]);
    }
  }, [sessionId, selectedFile, currentLine]);

  const chatApplyLine = useCallback(
    async (instruction: string) => {
      if (!sessionId || !selectedFile || currentLine == null) return;
      setChatApplyLoading(true);
      const msg = instruction.trim() || "Apply a secure fix to this line.";
      try {
        const { data } = await api.post<{
          status: string;
          file_path: string;
          line: number;
          model: string;
        }>(`/ide/${sessionId}/chat-apply`, {
          file_path: selectedFile,
          line_number: currentLine,
          message: msg,
        });
        toast.success(`Line fix applied via OpenRouter (${data.model || "openrouter"})`);
        setChatMessages((prev) => [
          ...prev,
          { role: "user", content: `[Apply to line ${currentLine}] ${msg}` },
          {
            role: "assistant",
            content: `Applied the suggested change to **\`${data.file_path}\`** at line **${data.line}**.`,
          },
        ]);
        await loadFile(selectedFile);
        await loadFindings();
      } catch (err: unknown) {
        const d = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
        toast.error(typeof d === "string" ? d : "Could not apply line fix. Check OpenRouter and try again.");
      } finally {
        setChatApplyLoading(false);
      }
    },
    [sessionId, selectedFile, currentLine, loadFile, loadFindings],
  );

  const askAIAboutFinding = useCallback(async (annotation: Annotation) => {
    const prompt = [
      `Explain this finding and provide a concrete remediation plan.`,
      `File: ${selectedFile || "unknown"}`,
      `Line: ${annotation.line}`,
      `Type: ${annotation.vuln_type}`,
      `Severity: ${annotation.severity}`,
      `Description: ${annotation.message}`,
    ].join("\n");
    setAgentTab("chat");
    await sendChatMessage(prompt);
  }, [selectedFile, sendChatMessage]);

  const applyFix = useCallback(async (annotation: Annotation) => {
    if (!sessionId || !selectedFile) {
      toast.error("File context missing for fix.");
      return;
    }
    const inFile = findings[selectedFile] || [];
    const fromAnyFile = Object.values(findings)
      .flat()
      .find((f) => f.id === annotation.sourceFindingId);
    const byId = annotation.sourceFindingId
      ? inFile.find((f) => f.id === annotation.sourceFindingId) || fromAnyFile
      : undefined;
    const matchedFinding =
      byId ||
      inFile.find(
        (f) =>
          f.line_number === annotation.line && f.vuln_type === annotation.vuln_type,
      );
    setFixInProgress(true);
    let fixedCode: string | undefined;
    let suggestModel: string | undefined;
    try {
      const { data } = await api.post<{
        fixed_line: string;
        file_path?: string;
        /** Set by server — actual OpenRouter model (default google/gemma-4-31b-it:free) */
        model?: string;
      }>(`/ide/${sessionId}/suggest-fix`, {
        file_path: selectedFile,
        line_number: annotation.line,
        vuln_type: annotation.vuln_type,
        message: annotation.message,
      });
      fixedCode = data?.fixed_line;
      suggestModel = data?.model;
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail;
      toast.error(
        typeof msg === "string"
          ? msg
          : "AI could not generate a fix. Set OPENROUTER_API_KEY (OpenRouter) — default model: google/gemma-4-31b-it:free.",
      );
      return;
    } finally {
      setFixInProgress(false);
    }
    const fromOpenRouter = Boolean((fixedCode ?? "").trim());
    let codeToApply = (fixedCode ?? "").trim();
    if (!codeToApply) {
      const scanAi = matchedFinding?.ai_fix?.defense_examples?.[0]?.code_after;
      codeToApply = (scanAi?.trim() || annotation.quick_fix?.trim() || "");
    }
    if (!codeToApply) {
      toast.error("No fix text available from the model or scan.");
      return;
    }
    const applyPath = selectedFile;
    try {
      await api.post(`/ide/${sessionId}/fix`, {
        file_path: applyPath,
        line_number: annotation.line,
        fixed_code: codeToApply,
        finding_id: matchedFinding?.id,
      });
      if (fromOpenRouter) {
        toast.success(
          `AI fix applied via OpenRouter (${suggestModel || "google/gemma-4-31b-it:free"}).`,
        );
      } else {
        toast.success(
          "Fix applied (scan / quick fix text — not a live model call; set OPENROUTER_API_KEY for Gemma on Fix with AI).",
        );
      }
      setActiveAnnotation(null);
      await loadFile(applyPath);
      await loadFindings();
    } catch {
      toast.error("Failed to apply AI fix.");
    }
  }, [sessionId, selectedFile, findings, loadFile, loadFindings]);

  const jumpToFinding = useCallback(
    async (path: string, line: number, findingId: string) => {
      const fileKey = resolveFindingsFileKey(findings, path) || path;
      const list = findings[fileKey] || findings[path] || [];
      const fMatch =
        list.find((x) => x.id === findingId) ||
        list.find((x) => x.line_number === line);
      const lineToUse = Math.max(1, fMatch?.line_number ?? line);
      const selectedResolved =
        resolveFindingsFileKey(findings, selectedFile || "") || selectedFile;
      const alreadyThisFile = Boolean(
        selectedFile &&
          (selectedResolved === fileKey ||
            selectedFile === fileKey ||
            selectedFile === path),
      );

      let anns: Annotation[] = [];
      if (alreadyThisFile) {
        anns = annotations;
      } else {
        const data = (await loadFile(fileKey)) || (await loadFile(path));
        if (!data) {
          toast.error("Could not open the file for this finding.");
          return;
        }
        anns = data.annotations || [];
      }

      setWidgetPos(defaultCardTopRight());
      setAgentTab("findings");

      const showPopup = (ann: Annotation | null) => {
        if (ann) {
          setActiveAnnotation(ann);
        } else {
          setActiveAnnotation(null);
          toast.error(
            "Could not open finding details. Open the file and click a red margin dot, or re-open from the file tree.",
          );
        }
      };

      const fromApi = anns.find((a) => a.line === lineToUse);
      if (fromApi) {
        showPopup({ ...fromApi, sourceFindingId: fMatch?.id || findingId });
      } else if (fMatch) {
        showPopup(
          buildAnnotationFromFinding(
            fMatch,
            fMatch.line_number ?? lineToUse,
          ),
        );
      } else {
        showPopup(null);
      }

      let attempts = 0;
      const t = window.setInterval(() => {
        attempts += 1;
        const editor = editorRef.current;
        if (editor) {
          editor.revealLineInCenter(lineToUse);
          editor.setPosition({ lineNumber: lineToUse, column: 1 });
          editor.focus();
          setCurrentLine(lineToUse);
          const vis = editor.getScrolledVisiblePosition({
            lineNumber: lineToUse,
            column: 1,
          });
          if (vis?.top != null) {
            setWidgetPos(clampCardPos(40 + vis.top, rightAlignedLeft()));
          }
          window.clearInterval(t);
        } else if (attempts > 40) {
          window.clearInterval(t);
        }
      }, 50);
    },
    [selectedFile, loadFile, annotations, findings, defaultCardTopRight, clampCardPos, rightAlignedLeft],
  );

  const downloadWorkspaceZip = useCallback(async () => {
    if (!sessionId) return;
    try {
      const { data } = await api.get<Blob>(`/ide/${sessionId}/download`, {
        responseType: "blob",
      });
      const name = (session?.repo_name || "code").replace(/\//g, "_");
      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name}_workspace.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(
        "Could not download zip. Wait until the session is ready and files are loaded.",
      );
    }
  }, [sessionId, session?.repo_name]);

  const filterTree = (nodes: FileNode[], query: string): FileNode[] => {
    if (!query) return nodes;
    const lowerQuery = query.toLowerCase();
    return nodes.reduce((acc, node) => {
      if (node.type === "directory" && node.children) {
        const filteredChildren = filterTree(node.children, query);
        if (filteredChildren.length > 0 || node.name.toLowerCase().includes(lowerQuery)) {
          acc.push({ ...node, children: filteredChildren });
        }
      } else if (node.name.toLowerCase().includes(lowerQuery)) {
        acc.push(node);
      }
      return acc;
    }, [] as FileNode[]);
  };

  if (loading) return <PageLoader />;

  if (loadError || !session) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-danger/10 border border-danger/20 rounded-full flex items-center justify-center mx-auto">
            <X className="w-10 h-10 text-danger" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-text">IDE Mode Unavailable</h2>
            <p className="text-muted">{loadError || "Could not initialize security session."}</p>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full py-3 bg-white/5 hover:bg-white/10 text-text border border-white/10 rounded-xl transition-all font-medium"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isReady = session.status === "ready";
  const filteredTree = filterTree(session.file_tree || [], searchQuery);

  return (
    <div className="h-screen bg-bg flex flex-col overflow-hidden text-text select-none">
      <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-surface shrink-0 shadow-sm">
        <div className="flex items-center gap-6">
          <button onClick={() => navigate("/dashboard")} className="p-2 bg-black/5 hover:bg-black/10 rounded-xl text-muted hover:text-text transition-all border border-border">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center border border-accent/20">
              <Shield className="w-4 h-4 text-accent" />
            </div>
            <span className="text-sm font-bold tracking-tight text-text">{session.repo_name || "Code Analysis"}</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-3">
            <span className={clsx(
              "text-[10px] px-2.5 py-1 rounded-lg border font-bold uppercase tracking-widest",
              isReady ? "text-success border-success/30 bg-success/10 shadow-sm shadow-success/5" : "text-blue-400 border-blue-400/30 bg-blue-400/10 animate-pulse shadow-sm shadow-blue-400/5",
            )}>
              {isReady ? "SESSION READY" : session.status.toUpperCase()}
            </span>
            {session.security_score !== undefined && isReady && (
              <span className={clsx(
                "text-[10px] px-2.5 py-1 rounded-lg border font-bold",
                session.security_score > 80 ? "text-success border-success/30 bg-success/5" : "text-warning border-warning/30 bg-warning/5 shadow-sm"
              )}>
                SCORE: {session.security_score}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isReady && (
            <button
              type="button"
              onClick={downloadWorkspaceZip}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download fixed (.zip)
            </button>
          )}
          {session.scan?.id && (
            <button
              onClick={() => navigate(`/scan/${session.scan.id}`)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 transition-colors"
            >
              Back to Scan Overview
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-68 flex min-h-0 flex-shrink-0 flex-col bg-bg border-r border-border">
          <div className="p-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted group-focus-within:text-accent transition-colors" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-border rounded-xl py-2 pl-9 pr-3 text-[11px] text-text placeholder-muted focus:outline-none focus:border-accent/50 focus:bg-surface transition-all"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar px-1 pb-10">
            {filteredTree.length === 0 ? (
              <div className="text-center py-8 opacity-40">
                <p className="text-[10px] uppercase font-bold tracking-widest italic">{session.status !== "ready" ? "Initializing..." : "No files"}</p>
              </div>
            ) : (
              filteredTree.map(node => (
                <FileTreeNode
                  key={node.path}
                  node={node}
                  depth={0}
                  onSelect={loadFile}
                  selectedPath={selectedFile}
                  fileScores={session.file_scores || {}}
                  findingsByFile={findings}
                />
              ))
            )}
          </div>
        </div>

        <div
          ref={editorColumnRef}
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-surface border-l border-border"
        >
          {selectedFile && (
            <div className="h-10 flex items-center px-4 bg-surface border-b border-border grow-0 shrink-0">
              <File className="w-3.5 h-3.5 text-accent mr-2" />
              <span className="text-[11px] text-text font-mono tracking-tight font-medium truncate">{selectedFile}</span>
            </div>
          )}
          
          {!selectedFile ? (
            <div className="h-full flex items-center justify-center p-10">
              <div className="max-w-sm text-center opacity-30">
                <Shield className="w-20 h-20 mx-auto mb-6 text-dim" />
                <h3 className="text-lg font-bold mb-2">Secure Workspace</h3>
                <p className="text-sm">
                  {isReady ? "Select a file from the sidebar to begin security audit." : "Waiting for scan analysis and indexing..."}
                </p>
              </div>
            </div>
          ) : (
            <>
              <Editor
                height="100%"
                language={fileLanguage}
                value={fileContent}
                theme="light"
                options={{
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', monospace",
                  minimap: { enabled: true },
                  scrollBeyondLastLine: false,
                  lineNumbers: "on",
                  glyphMargin: true,
                  readOnly: false,
                  wordWrap: "on",
                  automaticLayout: true,
                  padding: { top: 12 },
                  smoothScrolling: true,
                  cursorBlinking: "expand",
                  renderLineHighlight: "all",
                }}
                onMount={(editor, monaco) => {
                  editorRef.current = editor;
                  monacoRef.current = monaco;

                  // ── Silence Monaco worker 'Unexpected usage' errors ────────
                  const originalHandler = window.onunhandledrejection;
                  window.onunhandledrejection = (event) => {
                    if (event.reason?.message?.includes("Unexpected usage")) {
                      event.preventDefault();
                      return;
                    }
                    if (originalHandler) originalHandler.call(window, event);
                  };

                  const style = document.createElement("style");
                  style.textContent = `
                    .vuln-line-critical { background: rgba(127,29,29,0.28) !important; border-left: 2px solid #b91c1c !important; }
                    .vuln-line-warning { background: rgba(153,27,27,0.18) !important; border-left: 2px solid #dc2626 !important; }
                    .vuln-line-selected { background: rgba(127,29,29,0.38) !important; border-left: 2px solid #ef4444 !important; }
                    .glyph-critical { background-color: #ef4444; border-radius: 50%; scale: 0.6; }
                    .glyph-warning { background-color: #f97316; border-radius: 50%; scale: 0.6; }
                    .glyph-selected { background-color: #b91c1c; border-radius: 50%; scale: 0.7; }
                  `;
                  document.head.appendChild(style);
                  editor.onMouseDown(handleEditorClick);
                }}
                onChange={value => {
                  if (value !== undefined) setFileContent(value);
                }}
              />

              <AnimatePresence>
                {activeAnnotation && (
                  <div
                    className="pointer-events-none absolute z-50"
                    style={{
                      top: widgetPos.top,
                      left: widgetPos.left,
                    }}
                  >
                    <div className="pointer-events-auto shadow-2xl">
                      <QuickFixWidget
                        annotation={activeAnnotation}
                        onApply={applyFix}
                        onAskAI={askAIAboutFinding}
                        onDismiss={() => setActiveAnnotation(null)}
                        onDragHandlePointerDown={onFindingCardDragPointerDown}
                        currentFile={selectedFile}
                        isFixing={fixInProgress}
                      />
                    </div>
                  </div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        <div className="flex w-80 min-w-0 min-h-0 flex-shrink-0 flex-col bg-surface border-l border-border shadow-md">
          <AgentPanel
            session={session}
            findings={findings}
            onFindingClick={jumpToFinding}
            currentFile={selectedFile}
            currentLine={currentLine}
            progressEvents={progressEvents}
            chatMessages={chatMessages}
            onSendMessage={sendChatMessage}
            onChatApplyLine={chatApplyLine}
            chatApplyLoading={chatApplyLoading}
            tab={agentTab}
            onTabChange={setAgentTab}
          />
        </div>
      </div>
    </div>
  );
}

const AlertTriangle = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
);
