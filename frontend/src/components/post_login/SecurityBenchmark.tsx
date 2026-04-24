import { motion } from "framer-motion";
import { clsx } from "clsx";

interface BenchmarkProps {
  score: number;
  techStack: string[];
}

const INDUSTRY_BENCHMARKS: Record<string, { name: string; avg: number }> = {
  saas: { name: "SaaS Applications", avg: 72 },
  ecommerce: { name: "E-commerce Sites", avg: 61 },
  cms: { name: "CMS / WordPress", avg: 55 },
  fintech: { name: "FinTech", avg: 74 },
  healthcare: { name: "Healthcare", avg: 58 },
  average: { name: "Average Website", avg: 65 },
};

function detectIndustry(techStack: string[]): string {
  const lower = techStack.join(" ").toLowerCase();
  if (lower.includes("wordpress") || lower.includes("drupal") || lower.includes("joomla")) return "cms";
  if (lower.includes("woocommerce") || lower.includes("shopify") || lower.includes("magento")) return "ecommerce";
  if (lower.includes("django") || lower.includes("react") || lower.includes("next")) return "saas";
  return "average";
}

export function SecurityBenchmark({ score, techStack }: BenchmarkProps) {
  const industry = detectIndustry(techStack);
  const primary = INDUSTRY_BENCHMARKS[industry];
  const allBenchmarks = Object.entries(INDUSTRY_BENCHMARKS).filter(([k]) => k !== "average");
  const avgScores = allBenchmarks.map(([, v]) => v.avg);
  const below = avgScores.filter((a) => score > a).length;
  const pctile = Math.round((below / avgScores.length) * 100);

  const scoreColor = score >= 80 ? "#22c55e" : score >= 60 ? "#eab308" : score >= 40 ? "#f97316" : "#ef4444";
  const criticalFixed = Math.min(3, Math.round((100 - score) / 20));
  const projectedScore = Math.min(100, score + criticalFixed * 12);

  return (
    <div className="space-y-5">
      <div className="bg-surface/50 rounded-xl p-4 border border-[rgba(255,255,255,0.06)]">
        <p className="text-sm text-text leading-relaxed">
          {pctile >= 70
            ? `Your score of ${score}/100 puts you in the top ${100 - pctile}% of ${primary.name.toLowerCase()}.`
            : pctile >= 40
              ? `Your score of ${score}/100 is near the industry average for ${primary.name.toLowerCase()} (${primary.avg}/100).`
              : `Your score of ${score}/100 is below the industry average for ${primary.name.toLowerCase()} (${primary.avg}/100).`}
        </p>
      </div>

      <div className="space-y-3">
        <BenchmarkRow label="Your Score" score={score} isYou color={scoreColor} />
        {allBenchmarks.map(([key, bench]) => (
          <BenchmarkRow
            key={key}
            label={bench.name}
            score={bench.avg}
            isYou={false}
            isHighlighted={key === industry}
            color="#6366f1"
          />
        ))}
      </div>

      {score < 80 && (
        <div className="bg-accent/5 border border-accent/20 rounded-xl p-4">
          <p className="text-xs text-accent uppercase tracking-wider mb-1">Improvement estimate</p>
          <p className="text-sm text-text">
            Fixing your {criticalFixed} critical issue{criticalFixed !== 1 ? "s" : ""} would bring your score to{" "}
            <span className="text-success font-bold">{projectedScore}/100</span>.
          </p>
        </div>
      )}
    </div>
  );
}

function BenchmarkRow({
  label,
  score,
  isYou,
  isHighlighted = false,
  color,
}: {
  label: string;
  score: number;
  isYou: boolean;
  isHighlighted?: boolean;
  color: string;
}) {
  return (
    <div className={clsx("flex items-center gap-3 p-2 rounded-xl", isHighlighted && "bg-accent/5 border border-accent/20")}>
      <div className="w-32 flex-shrink-0">
        <p className={clsx("text-xs truncate", isYou ? "text-text font-medium" : "text-muted")}>{isYou ? "You" : label}</p>
        {isHighlighted && !isYou && <p className="text-[10px] text-accent">Your industry</p>}
      </div>
      <div className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </div>
      <span className={clsx("text-xs font-mono w-10 text-right flex-shrink-0", isYou ? "text-text font-bold" : "text-muted")}>
        {score}
      </span>
    </div>
  );
}
