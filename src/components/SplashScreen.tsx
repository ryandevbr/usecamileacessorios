import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { STORE_CONFIG } from "@/config/store.config";

const SPLASH_VISIBLE_MS = 1400;
const SPLASH_FADEOUT_MS = 400;

export function SplashScreen() {
  const routerPathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const isDisabled = STORE_CONFIG.splashScreen?.enabled === false;
  const isAdminRoute =
    routerPathname.startsWith("/admin") ||
    (typeof window !== "undefined" && window.location.pathname.startsWith("/admin"));

  const [entered, setEntered] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [mounted, setMounted] = useState(() => !isDisabled && !isAdminRoute);
  const [logoFailed, setLogoFailed] = useState(false);

  const styleVariant = STORE_CONFIG.splashScreen?.style ?? "fade";

  useEffect(() => {
    if (isDisabled || isAdminRoute || !mounted) {
      setMounted(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const enterFrame = window.requestAnimationFrame(() => {
      setEntered(true);
    });

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      document.body.style.overflow = previousOverflow;
    }, SPLASH_VISIBLE_MS);

    const unmountTimer = window.setTimeout(() => {
      setMounted(false);
    }, SPLASH_VISIBLE_MS + SPLASH_FADEOUT_MS);

    return () => {
      window.cancelAnimationFrame(enterFrame);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDisabled, isAdminRoute, mounted]);

  if (isDisabled || isAdminRoute || !mounted) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label={`Carregando ${STORE_CONFIG.name}`}
      className={[
        "fixed inset-0 z-9999 bg-background flex flex-col items-center justify-center transition-opacity duration-400 ease-out",
        exiting ? "opacity-0 pointer-events-none" : "opacity-100",
      ].join(" ")}
    >
      {styleVariant === "split" && (
        <>
          <div
            aria-hidden="true"
            className={[
              "pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-background transition-transform duration-400 ease-in-out",
              exiting ? "-translate-y-full" : "translate-y-0",
            ].join(" ")}
          />
          <div
            aria-hidden="true"
            className={[
              "pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-background transition-transform duration-400 ease-in-out",
              exiting ? "translate-y-full" : "translate-y-0",
            ].join(" ")}
          />
        </>
      )}

      <div className="relative flex flex-col items-center justify-center px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-36 w-56 rounded-full bg-primary/15 blur-3xl"
        />

        <div
          className={[
            "relative flex items-center justify-center transition-all duration-500 ease-out motion-safe:animate-[splash-logo-in_0.5s_ease-out_forwards]",
            entered ? "opacity-100 scale-100" : "opacity-0 scale-95",
          ].join(" ")}
        >
          {!logoFailed ? (
            <img
              src="/logo.png"
              alt={STORE_CONFIG.name}
              onError={() => setLogoFailed(true)}
              className="h-24 sm:h-28 w-auto max-w-60 object-contain"
            />
          ) : (
            <span className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-foreground text-center">
              {STORE_CONFIG.name}
            </span>
          )}
        </div>

        <div
          aria-hidden="true"
          className="relative mt-6 h-0.5 w-32 sm:w-40 overflow-hidden rounded-full bg-primary/15"
        >
          <div className="h-full w-full origin-left bg-primary animate-[splash-progress_1.4s_cubic-bezier(0.22,1,0.36,1)_forwards]" />
        </div>
      </div>
    </div>
  );
}
