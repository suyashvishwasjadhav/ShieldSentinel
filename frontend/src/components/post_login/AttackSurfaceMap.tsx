import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../../lib/api";
import { clsx } from "clsx";

interface SurfaceNode {
  id:         string;
  label:      string;
  full_url:   string;
  risk:       string;
  vuln_count: number;
  vulns:      string[];
}

interface SurfaceEdge {
  source: string;
  target: string;
}

interface SurfaceData {
  nodes: SurfaceNode[];
  edges: SurfaceEdge[];
}

const RISK_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high:     "#f97316",
  medium:   "#eab308",
  low:      "#3b82f6",
  safe:     "#22c55e",
};

function NodeCard({
  node, selected, onClick,
}: {
  node: SurfaceNode;
  selected: boolean;
  onClick: () => void;
}) {
  const color = RISK_COLORS[node.risk] || "#6b7280";
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className={clsx(
        "p-3 rounded-xl border cursor-pointer",
        "transition-all",
        selected
          ? "border-[2px]"
          : "border-[rgba(255,255,255,0.06)]",
      )}
      style={selected ? {
        borderColor: color,
        background:  `${color}12`,
      } : {}}
    >
      <div className="flex items-start
                      justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-mono text-text
                        truncate">
            {node.label}
          </p>
          <p className="text-xs text-dim mt-0.5
                        truncate">
            {node.full_url}
          </p>
        </div>
        <div
          className="w-3 h-3 rounded-full
                     flex-shrink-0 mt-0.5"
          style={{ background: color }}
        />
      </div>
      {node.vuln_count > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {node.vulns.slice(0, 2).map((v, i) => (
            <span
              key={i}
              className="text-[10px] px-1.5 py-0.5
                         rounded-full font-mono"
              style={{
                background: `${color}15`,
                color,
              }}
            >
              {v.length > 20
                ? v.slice(0, 20) + "…"
                : v}
            </span>
          ))}
          {node.vulns.length > 2 && (
            <span className="text-[10px]
                             text-dim">
              +{node.vulns.length - 2} more
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function AttackSurfaceMap({
  scanId,
}: {
  scanId: string;
}) {
  const [data,     setData]     =
    useState<SurfaceData | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] =
    useState<SurfaceNode | null>(null);
  const [filter,   setFilter]   = useState("all");

  useEffect(() => {
    api.get(`/scans/${scanId}/attack-surface`)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scanId]);

  if (loading) {
    return (
      <div className="flex items-center
                      justify-center h-40">
        <div className="w-6 h-6 border-2
                        border-accent
                        border-t-transparent
                        rounded-full animate-spin" />
      </div>
    );
  }

  if (!data || !data.nodes.length) {
    return (
      <div className="text-center py-10">
        <p className="text-muted text-sm">
          No attack surface data for this scan.
        </p>
        <p className="text-dim text-xs mt-1">
          Only URL scans generate attack surface maps.
        </p>
      </div>
    );
  }

  const FILTERS = [
    "all", "critical", "high",
    "medium", "low", "safe",
  ];

  const filtered = data.nodes.filter(n =>
    filter === "all" || n.risk === filter
  );

  const riskCounts = data.nodes.reduce(
    (acc, n) => {
      acc[n.risk] = (acc[n.risk] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div className="space-y-4">

      {/* Summary stats */}
      <div className="grid grid-cols-5 gap-2">
        {Object.entries(RISK_COLORS).map(
          ([risk, color]) => (
            <div
              key={risk}
              className="text-center p-2 rounded-xl
                         border border-[rgba(255,255,255,0.06)]"
            >
              <p className="text-lg font-head
                             font-bold font-mono"
                 style={{ color }}>
                {riskCounts[risk] || 0}
              </p>
              <p className="text-[10px] text-muted
                            capitalize mt-0.5">
                {risk}
              </p>
            </div>
          )
        )}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              "text-xs px-3 py-1 rounded-full",
              "border transition-colors capitalize",
              filter === f
                ? "border-accent bg-accent/10 text-accent"
                : "border-[rgba(255,255,255,0.06)] text-muted hover:text-text",
            )}
          >
            {f}
            {f !== "all" && riskCounts[f]
              ? ` (${riskCounts[f]})`
              : ""}
          </button>
        ))}
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2
                      gap-3 max-h-96
                      overflow-y-auto">
        {filtered.map(node => (
          <NodeCard
            key={node.id}
            node={node}
            selected={selected?.id === node.id}
            onClick={() =>
              setSelected(
                selected?.id === node.id
                  ? null
                  : node
              )
            }
          />
        ))}
        {filtered.length === 0 && (
          <p className="text-muted text-sm
                        col-span-2 text-center py-6">
            No nodes match this filter
          </p>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(RISK_COLORS).map(
          ([risk, color]) => (
            <div key={risk}
                 className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5
                              rounded-full"
                   style={{ background: color }} />
              <span className="text-xs text-muted
                               capitalize">
                {risk}
              </span>
            </div>
          )
        )}
      </div>

    </div>
  );
}
