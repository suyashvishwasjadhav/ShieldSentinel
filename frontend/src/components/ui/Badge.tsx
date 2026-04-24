import { clsx } from "clsx";

type Severity = "critical" | "high" | "medium" |
                "low" | "info";
type Status = "queued" | "running" | "complete" |
              "failed" | "cancelled";

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

const SEVERITY_STYLES: Record<Severity, string> = {
  critical: "bg-red-500/15 text-red-400 " +
            "border border-red-500/30",
  high:     "bg-orange-500/15 text-orange-400 " +
            "border border-orange-500/30",
  medium:   "bg-yellow-500/15 text-yellow-400 " +
            "border border-yellow-500/30",
  low:      "bg-blue-500/15 text-blue-400 " +
            "border border-blue-500/30",
  info:     "bg-gray-500/15 text-gray-400 " +
            "border border-gray-500/30",
};

export function SeverityBadge({
  severity,
  className,
}: SeverityBadgeProps) {
  return (
    <span className={clsx(
      "inline-flex items-center px-2 py-0.5",
      "rounded-full text-xs font-medium font-mono",
      "uppercase tracking-wider",
      SEVERITY_STYLES[severity],
      className,
    )}>
      {severity}
    </span>
  );
}

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const STATUS_STYLES: Record<Status, {
  bg: string; dot: string; label: string;
}> = {
  queued:    { bg: "bg-gray-500/15 text-gray-400 border-gray-500/30",   dot: "bg-gray-400",   label: "Queued" },
  running:   { bg: "bg-blue-500/15 text-blue-400 border-blue-500/30",   dot: "bg-blue-400",   label: "Running" },
  complete:  { bg: "bg-green-500/15 text-green-400 border-green-500/30",dot: "bg-green-400",  label: "Complete" },
  failed:    { bg: "bg-red-500/15 text-red-400 border-red-500/30",      dot: "bg-red-400",    label: "Failed" },
  cancelled: { bg: "bg-gray-500/15 text-gray-400 border-gray-500/30",   dot: "bg-gray-400",   label: "Cancelled" },
};

export function StatusBadge({
  status,
  className,
}: StatusBadgeProps) {
  const s = STATUS_STYLES[status];
  return (
    <span className={clsx(
      "inline-flex items-center gap-1.5 px-2.5 py-1",
      "rounded-full text-xs font-medium border",
      s.bg, className,
    )}>
      <span className={clsx(
        "w-1.5 h-1.5 rounded-full",
        s.dot,
        status === "running" && "animate-pulse",
      )} />
      {s.label}
    </span>
  );
}
