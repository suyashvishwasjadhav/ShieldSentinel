import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Copy, Check, AlertTriangle, Shield,
  DollarSign, Code, Lightbulb, Terminal,
  ExternalLink, CheckCircle, Clock,
} from "lucide-react";
import { api } from "../../lib/api";
import { clsx } from "clsx";
import toast from "react-hot-toast";

interface FindingDetailProps {
  finding: any;
  onUpdate?: () => void;
}

function CopyBtn({ text, label = "" }: {
  text: string; label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success(
          label
            ? `${label} copied!`
            : "Copied!"
        );
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex items-center gap-1.5 px-2
                 py-1 rounded text-xs text-muted
                 hover:text-text hover:bg-surface
                 transition-colors"
    >
      {copied
        ? <><Check className="w-3 h-3 text-success" />
            Copied</>
        : <><Copy className="w-3 h-3" />
            {label || "Copy"}</>}
    </button>
  );
}

function CodeBlock({
  code, language = "", label, variant = "neutral",
}: {
  code: string; language?: string;
  label?: string;
  variant?: "vulnerable" | "secure" | "neutral";
}) {
  const styles = {
    vulnerable:
      "border-l-4 border-danger/60 bg-danger/5",
    secure:
      "border-l-4 border-success/60 bg-success/5",
    neutral: "bg-[#0a0a0a]",
  };

  return (
    <div className={clsx(
      "rounded-xl overflow-hidden border",
      "border-[rgba(255,255,255,0.06)]",
    )}>
      {label && (
        <div className={clsx(
          "flex items-center justify-between",
          "px-3 py-1.5 border-b",
          "border-[rgba(255,255,255,0.06)]",
          variant === "vulnerable"
            ? "bg-danger/10"
            : variant === "secure"
              ? "bg-success/10"
              : "bg-surface",
        )}>
          <span className={clsx(
            "text-xs font-medium",
            variant === "vulnerable"
              ? "text-danger"
              : variant === "secure"
                ? "text-success"
                : "text-muted",
          )}>
            {label}
          </span>
          <CopyBtn text={code} />
        </div>
      )}
      <div className={clsx(
        "p-3 relative",
        styles[variant],
      )}>
        {!label && (
          <div className="absolute top-2 right-2">
            <CopyBtn text={code} />
          </div>
        )}
        <pre className={clsx(
          "text-xs font-mono whitespace-pre-wrap",
          "overflow-x-auto leading-relaxed",
          variant === "vulnerable"
            ? "text-red-300"
            : variant === "secure"
              ? "text-green-300"
              : "text-gray-300",
        )}>
          {code}
        </pre>
      </div>
    </div>
  );
}

export function FindingDetail({
  finding,
  onUpdate,
}: FindingDetailProps) {
  const [fixData, setFixData] = useState<any>(
    finding.ai_fix?.status === "ready"
      ? { status: "ready", ai_fix: finding.ai_fix, waf_rule: finding.waf_rule }
      : null
  );

  const [loadingFix, setLoadingFix] = useState(
    finding.ai_fix?.status === "pending"
  );
  const [generating, setGenerating] = useState(false);
  const canGenerate =
    !fixData &&
    !loadingFix &&
    !generating &&
    finding.attack_worked &&
    ["critical", "high", "medium"].includes(finding.severity);

  const [activeWafTab, setActiveWafTab] = useState("modsecurity");
  const [markedFixed, setMarkedFixed] = useState(!!finding.marked_fixed_at);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [pollError, setPollError] = useState(false);

  // Auto-poll if we start in a pending state or if the finding changes
  useEffect(() => {
    if (finding.ai_fix?.status === "ready") {
      setFixData({ status: "ready", ai_fix: finding.ai_fix, waf_rule: finding.waf_rule });
      setLoadingFix(false);
      setGenerating(false);
    } else if (finding.ai_fix?.status === "pending") {
      setFixData(null);
      setLoadingFix(true);
      setGenerating(false);
      startPolling();
    } else {
      setFixData(null);
      setLoadingFix(false);
      setGenerating(false);
    }
  }, [finding.id, finding.ai_fix?.status]);

  const fix = fixData?.ai_fix || (finding.ai_fix?.status === "ready" ? finding.ai_fix : null);
  const waf = fixData?.waf_rule || finding.waf_rule;

  async function startPolling() {
    setPollError(false);
    let attempts = 0;
    const MAX = 24; // 120s timeout (24 attempts * 5s)

    const poll = async () => {
      try {
        const { data: d } = await api.get(`/findings/${finding.id}/fix`);
        if (d.status === "ready" && d.ai_fix && d.ai_fix.status === "ready") {
          setFixData(d);
          setLoadingFix(false);
          setGenerating(false);
          if (onUpdate) onUpdate();
          return;
        }
        attempts++;
        if (attempts >= MAX) {
          setLoadingFix(false);
          setGenerating(false);
          setPollError(true);
          return;
        }
        setTimeout(poll, 5000);
      } catch {
        setLoadingFix(false);
        setGenerating(false);
        setPollError(true);
      }
    };
    poll();
  }

  // ── On-demand: called only when user clicks the button ────────
  const handleGenerateFix = async () => {
    if (generating || loadingFix) return;
    setGenerating(true);
    setPollError(false);

    try {
      const { data } = await api.get(`/findings/${finding.id}/fix`);
      if (data.status === "ready" && data.ai_fix?.status === "ready") {
        setFixData(data);
        setGenerating(false);
        return;
      }

      // Backend is generating — start polling
      setGenerating(false);
      setLoadingFix(true);
      startPolling();
    } catch {
      toast.error("Could not start AI generation");
      setGenerating(false);
      setPollError(true);
    }
  };

  const handleMarkFixed = async () => {
    try {
      await api.post(
        `/findings/${finding.id}/mark-fixed`
      );
      setMarkedFixed(true);
      toast.success("Marked as fixed");
    } catch {
      toast.error("Could not mark as fixed");
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const { data } = await api.post(
        `/findings/${finding.id}/verify-fix`
      );
      setVerifyResult(data);
    } catch {
      toast.error("Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className={clsx(
      "px-4 pb-5 pt-4 space-y-5 border-t",
      "border-[rgba(255,255,255,0.04)]",
      markedFixed && "opacity-60",
    )}>

      {(fix?.layman_explanation ||
        finding.layman_explanation) && (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-2">
            💬 In simple terms
          </p>
          <p className="text-sm text-text leading-relaxed
                        bg-surface/50 rounded-xl p-3">
            {fix?.layman_explanation ||
             finding.layman_explanation}
          </p>
        </div>
      )}

      {(finding.money_loss_min ||
        fix?.money_loss_min) && (
        <div className="bg-danger/5 border
                        border-danger/20 rounded-xl p-4">
          <div className="flex items-center
                          gap-2 mb-2">
            <DollarSign className="w-4 h-4
                                   text-danger" />
            <p className="text-xs text-danger
                          uppercase tracking-wider
                          font-medium">
              Estimated Financial Impact
            </p>
          </div>
          <p className="text-lg font-head font-bold
                        text-text font-mono">
            $
            {(
              finding.money_loss_min ||
              fix?.money_loss_min ||
              0
            ).toLocaleString()}
            {" — $"}
            {(
              finding.money_loss_max ||
              fix?.money_loss_max ||
              0
            ).toLocaleString()}
            <span className="text-sm text-muted
                             ml-1 font-normal
                             font-body">
              per incident
            </span>
          </p>
          {finding.attack_name && (
            <p className="text-xs text-muted mt-1
                          font-mono">
              Attack: {finding.attack_name}
            </p>
          )}
          {(fix?.breach_examples ||
            finding.breach_examples)?.length > 0 && (
            <div className="mt-3 space-y-2">
              {(
                fix?.breach_examples ||
                finding.breach_examples
              ).slice(0, 2).map(
                (ex: any, i: number) => (
                  <div key={i}
                       className="bg-danger/5 rounded-lg
                                  p-2.5 border
                                  border-danger/10">
                    <p className="text-xs font-medium
                                  text-red-400">
                      📰 {ex.company}
                      {ex.loss && ` — ${ex.loss}`}
                    </p>
                    <p className="text-xs text-muted
                                  mt-0.5">
                      {ex.detail}
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {fix?.attack_examples?.length > 0 && (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-3">
            ⚡ How attackers exploit this
          </p>
          <div className="space-y-3">
            {fix.attack_examples.map(
              (atk: any, i: number) => (
                <div key={i}
                     className="space-y-1.5">
                  <p className="text-xs font-medium
                                text-orange-400">
                    Attack {i + 1}: {atk.name}
                  </p>
                  <CodeBlock
                    code={atk.payload}
                    label="Payload"
                    variant="vulnerable"
                  />
                  {atk.explanation && (
                    <p className="text-xs text-muted
                                  pl-1">
                      → {atk.explanation}
                    </p>
                  )}
                  {atk.impact && (
                    <p className="text-xs text-danger
                                  pl-1 font-medium">
                      Impact: {atk.impact}
                    </p>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}

      {finding.evidence && (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-2">
            📋 Evidence from scan
          </p>
          <CodeBlock
            code={finding.evidence}
            variant="neutral"
          />
          {finding.url && (
            <p className="text-xs text-muted mt-1
                          font-mono">
              URL: {finding.url}
              {finding.parameter &&
                ` — param: ${finding.parameter}`}
            </p>
          )}
          {finding.file_path && (
            <p className="text-xs text-muted mt-1
                          font-mono">
              File: {finding.file_path}
              {finding.line_number &&
                `:${finding.line_number}`}
            </p>
          )}
        </div>
      )}

      {/* ── AI Generation ─────────────────────────────────── */}
      {(canGenerate || generating) && !loadingFix && (
        <div className="bg-accent/5 border border-accent/20
                        rounded-xl p-4 text-center">
          {generating ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted">Preparing AI engine...</p>
            </div>
          ) : (
            <>
              <p className="text-xs text-muted mb-3">
                🤖 AI analysis available for this finding
              </p>
              <button
                onClick={handleGenerateFix}
                className="inline-flex items-center gap-2 px-4 py-2
                           bg-accent hover:bg-accent/90 text-white
                           text-xs font-medium rounded-lg
                           transition-all active:scale-95"
              >
                ✨ Generate AI Analysis
              </button>
            </>
          )}
        </div>
      )}

      {loadingFix ? (
        <div className="bg-accent/5 border border-accent/20 rounded-xl p-6 text-center">
          <svg className="animate-spin w-8 h-8 text-accent mx-auto mb-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-sm font-medium text-text">
            Generating AI analysis...
          </p>
          <p className="text-xs text-muted mt-1.5">
            Usually takes 30–60 seconds
          </p>
        </div>
      ) : pollError ? (
        <div className="bg-danger/5 border border-danger/20 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-danger mx-auto mb-3 opacity-50" />
          <p className="text-sm font-medium text-text">AI Analysis timed out after 120s</p>
          <p className="text-xs text-muted mt-1 mb-4">
            The AI engine is busy. Please try again or check your API limits.
          </p>
          <button
            onClick={handleGenerateFix}
            className="text-xs font-bold text-accent uppercase tracking-wider hover:underline"
          >
            ↻ Retry Generation
          </button>
        </div>
      ) : fix?.defense_examples?.length > 0 ? (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-3">
            🛡️ How to defend
          </p>
          <div className="space-y-4">
            {fix.defense_examples.map(
              (def: any, i: number) => (
                <div key={i} className="space-y-2">
                  <p className="text-sm font-medium
                                text-text">
                    Method {i + 1}: {def.method}
                  </p>
                  <CodeBlock
                    code={def.code_before}
                    label="Before (vulnerable)"
                    variant="vulnerable"
                  />
                  <CodeBlock
                    code={def.code_after}
                    label="After (secure)"
                    variant="secure"
                  />
                  {def.explanation && (
                    <p className="text-xs text-muted
                                  bg-surface/50
                                  rounded-lg p-2">
                      ✓ {def.explanation}
                    </p>
                  )}
                </div>
              )
            )}
          </div>
          {fix.ai_suggestion && (
            <div className="mt-3 bg-accent/5 border
                            border-accent/20 rounded-xl
                            p-3">
              <p className="text-xs text-accent
                            font-medium">
                💡 {fix.ai_suggestion}
              </p>
            </div>
          )}
          {fix.services_to_use?.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-dim mb-1.5">
                🔧 Tools and libraries:
              </p>
              <div className="flex flex-wrap gap-2">
                {fix.services_to_use.map(
                  (s: string, i: number) => (
                    <span key={i}
                          className="text-xs bg-surface
                                     px-2 py-1 rounded-lg
                                     text-muted border
                                     border-[rgba(255,255,255,0.06)]">
                      {s}
                    </span>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      ) : finding.quick_fix ? (
        <div className="bg-success/5 border
                        border-success/20 rounded-xl
                        p-3">
          <p className="text-xs text-success
                        font-medium mb-1">
            ⚡ Quick fix
          </p>
          <p className="text-xs font-mono text-text">
            {finding.quick_fix}
          </p>
        </div>
      ) : null}

      {fix?.key_terms?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {fix.key_terms.map(
            (term: string, i: number) => (
              <span key={i}
                    className="text-xs bg-accent/10
                               text-accent px-2 py-0.5
                               rounded-full border
                               border-accent/20">
                {term}
              </span>
            )
          )}
        </div>
      )}

      {fix?.ide_prompt && (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-2">
            🤖 IDE prompt (Cursor / Copilot / Windsurf)
          </p>
          <div className="bg-[#0a0a0a] rounded-xl
                          border
                          border-[rgba(255,255,255,0.06)]
                          overflow-hidden">
            <div className="flex items-center
                            justify-between px-3 py-2
                            border-b
                            border-[rgba(255,255,255,0.06)]
                            bg-surface">
              <span className="text-xs text-muted">
                Paste directly into your AI IDE
              </span>
              <div className="flex gap-2">
                <CopyBtn
                  text={fix.ide_prompt}
                  label="for Cursor"
                />
                <CopyBtn
                  text={fix.ide_prompt}
                  label="for Copilot"
                />
              </div>
            </div>
            <textarea
              readOnly
              value={fix.ide_prompt}
              className="w-full bg-transparent p-3
                         text-xs font-mono text-gray-300
                         resize-none outline-none
                         leading-relaxed"
              rows={6}
            />
          </div>
        </div>
      )}

      {waf && (
        <div>
          <p className="text-xs text-muted uppercase
                        tracking-wider mb-2">
            🔥 WAF rules
          </p>
          <div className="border
                          border-[rgba(255,255,255,0.06)]
                          rounded-xl overflow-hidden">
            <div className="flex border-b
                            border-[rgba(255,255,255,0.06)]">
              {[
                ["modsecurity", "ModSecurity"],
                ["cloudflare",  "Cloudflare"],
                ["nginx_config", "Nginx"],
              ].map(([key, label]) => (
                waf[key] && (
                  <button
                    key={key}
                    onClick={() =>
                      setActiveWafTab(key)}
                    className={clsx(
                      "px-3 py-2 text-xs transition-colors",
                      activeWafTab === key
                        ? "text-accent border-b-2 border-accent"
                        : "text-muted hover:text-text",
                    )}
                  >
                    {label}
                  </button>
                )
              ))}
            </div>
            <div className="relative">
              <div className="absolute top-2 right-2
                              z-10">
                <CopyBtn
                  text={waf[activeWafTab] || ""}
                  label="rule"
                />
              </div>
              <pre className="text-xs font-mono
                              text-gray-300 p-3
                              overflow-x-auto
                              leading-relaxed
                              bg-[#0a0a0a]
                              max-h-32">
                {typeof waf[activeWafTab] === "string"
                  ? waf[activeWafTab]
                  : JSON.stringify(
                      waf[activeWafTab], null, 2
                    )}
              </pre>
            </div>
            {waf.description && (
              <div className="px-3 py-2 border-t
                              border-[rgba(255,255,255,0.06)]
                              bg-surface/30">
                <p className="text-xs text-muted">
                  {waf.description}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center
                      justify-between pt-1">
        <div className="flex items-center gap-3
                        text-xs text-dim">
          {fix?.effort_minutes && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              ~{fix.effort_minutes} min fix
            </span>
          )}
          {fix?.confidence && (
            <span>
              Confidence: {fix.confidence}%
            </span>
          )}
          {finding.cvss_score && (
            <span className={clsx(
              "font-mono font-medium",
              finding.cvss_score >= 9.0
                ? "text-red-400"
                : finding.cvss_score >= 7.0
                  ? "text-orange-400"
                  : "text-yellow-400",
            )}>
              CVSS: {finding.cvss_score}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {verifyResult && (
            <span className={clsx(
              "text-xs font-medium",
              verifyResult.still_vulnerable === false
                ? "text-success"
                : verifyResult.still_vulnerable
                  ? "text-danger"
                  : "text-muted",
            )}>
              {verifyResult.message}
            </span>
          )}
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="text-xs text-muted
                       hover:text-accent
                       transition-colors
                       disabled:opacity-50"
          >
            {verifying
              ? "Verifying..."
              : "🔁 Verify fix"}
          </button>
          <button
            onClick={handleMarkFixed}
            disabled={markedFixed}
            className={clsx(
              "text-xs px-3 py-1.5 rounded-lg",
              "transition-colors border",
              markedFixed
                ? "text-success border-success/30 bg-success/10"
                : "text-muted border-[rgba(255,255,255,0.08)] hover:text-success hover:border-success/30",
            )}
          >
            {markedFixed
              ? "✓ Marked fixed"
              : "✓ Mark as fixed"}
          </button>
        </div>
      </div>

    </div>
  );
}
