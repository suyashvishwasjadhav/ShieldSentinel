import { useMemo, useState } from "react";
import { User } from "lucide-react";

const failedAvatarUrls = new Set<string>();

type SafeAvatarProps = {
  src?: string | null;
  alt: string;
  name?: string;
  sizeClassName: string;
  imgClassName?: string;
  fallbackClassName?: string;
  iconClassName?: string;
};

export function SafeAvatar({
  src,
  alt,
  name,
  sizeClassName,
  imgClassName = "",
  fallbackClassName = "",
  iconClassName = "w-4 h-4 text-accent",
}: SafeAvatarProps) {
  const [failed, setFailed] = useState(false);
  const usableSrc = useMemo(() => {
    if (!src) return null;
    const trimmed = src.trim();
    if (!trimmed || failedAvatarUrls.has(trimmed)) return null;
    return trimmed;
  }, [src]);

  const initial = useMemo(() => {
    if (!name) return null;
    const first = name.trim().charAt(0);
    return first ? first.toUpperCase() : null;
  }, [name]);

  if (!usableSrc || failed) {
    return (
      <div
        className={`${sizeClassName} rounded-full bg-accent/20 flex items-center justify-center ${fallbackClassName}`.trim()}
      >
        {initial ? (
          <span className="text-accent text-xs font-semibold">{initial}</span>
        ) : (
          <User className={iconClassName} />
        )}
      </div>
    );
  }

  return (
    <img
      src={usableSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        failedAvatarUrls.add(usableSrc);
        setFailed(true);
      }}
      className={`${sizeClassName} rounded-full ${imgClassName}`.trim()}
    />
  );
}
