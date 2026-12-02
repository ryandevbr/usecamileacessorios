import { useState } from "react";
import { STORE_CONFIG } from "@/config/store.config";

interface StoreBrandLogoProps {
  className?: string;
  compact?: boolean;
}

export function StoreBrandLogo({ className = "", compact = false }: StoreBrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const initial = STORE_CONFIG.name.trim().charAt(0).toUpperCase() || "L";

  if (!failed) {
    return (
      <img
        src="/logo.png"
        alt={STORE_CONFIG.name}
        onError={() => setFailed(true)}
        className={className || (compact ? "h-11 sm:h-12 md:h-14 w-auto shrink-0 object-contain" : "h-20 sm:h-24 w-auto mx-auto object-contain")}
      />
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2.5 text-foreground ${compact ? "" : "justify-center"}`}
    >
      <span
        className={`grid shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/10 font-display font-semibold text-primary ${
          compact ? "size-10 text-lg" : "size-14 text-2xl"
        }`}
      >
        {initial}
      </span>
      <span className={`font-display tracking-wide ${compact ? "text-xl truncate" : "text-2xl"}`}>
        {STORE_CONFIG.name}
      </span>
    </div>
  );
}
