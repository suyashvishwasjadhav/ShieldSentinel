import { motion } from "framer-motion";

interface RiskGaugeProps {
  score: number;
  size?: number;
}

function getColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

function getGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

export function RiskGauge({
  score,
  size = 120,
}: RiskGaugeProps) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = ((100 - score) / 100) * circumference;
  const color = getColor(score);
  const grade = getGrade(score);

  return (
    <div className="relative inline-flex items-center
                    justify-center"
      style={{ width: size, height: size }}>
      <svg width={size} height={size}
           className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={8}
        />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progress }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{
            filter: `drop-shadow(0 0 8px ${color}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col
                      items-center justify-center">
        <span className="text-4xl font-mono font-bold text-text">
          {score}
        </span>
        <span className="text-[10px] text-muted font-bold uppercase tracking-widest mt-[-2px]">
          SCORE
        </span>
      </div>
    </div>
  );
}
