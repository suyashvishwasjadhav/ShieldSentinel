import { clsx } from "clsx";

interface SkeletonProps {
  className?: string;
  rows?: number;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={clsx(
      "skeleton rounded-lg",
      className,
    )} />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-card border border-[rgba(255,255,255,0.06)]
                    rounded-xl p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 py-3
                    border-b border-[rgba(255,255,255,0.04)]">
      <Skeleton className="h-4 w-8 rounded" />
      <Skeleton className="h-4 flex-1 rounded" />
      <Skeleton className="h-6 w-20 rounded-full" />
      <Skeleton className="h-4 w-16 rounded" />
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: SkeletonProps) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  );
}
