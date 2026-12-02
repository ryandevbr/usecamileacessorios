import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

const SPLASH_DURATION_MS = 1800;
const LASER_START_MS = 450;
const PANELS_OPEN_MS = 950;

export function SplashScreen() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isAdminRoute = pathname.startsWith("/admin");

  const [mounted, setMounted] = useState(true);
  const [entered, setEntered] = useState(false);
  const [laserActive, setLaserActive] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (isAdminRoute) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const enterFrame = window.requestAnimationFrame(() => setEntered(true));
    const laserTimer = window.setTimeout(() => setLaserActive(true), LASER_START_MS);
    const openingTimer = window.setTimeout(() => setOpening(true), PANELS_OPEN_MS);
    const unmountTimer = window.setTimeout(() => {
      setMounted(false);
      document.body.style.overflow = previousOverflow;
    }, SPLASH_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(enterFrame);
      window.clearTimeout(laserTimer);
      window.clearTimeout(openingTimer);
      window.clearTimeout(unmountTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [isAdminRoute]);

  if (!mounted || isAdminRoute) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Carregando Use Camile Acessórios"
      className="fixed inset-0 z-9999 pointer-events-none"
    >
      <div
        aria-hidden="true"
        className={`splash-panel absolute inset-x-0 top-0 h-1/2 bg-[#050505] ${
          opening ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center pb-2">
          <div
            className={`splash-frame mb-1 flex justify-end ${
              entered ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 72 72"
              className="h-14 w-14 overflow-visible"
              fill="none"
            >
              <rect
                x="10"
                y="10"
                width="52"
                height="52"
                rx="7"
                stroke="#D91A80"
                strokeWidth="1.25"
              />
              <path
                d="M10 1.5 12.5 8l6 2-6 2.5L10 19l-2.5-6.5-6-2.5 6-2L10 1.5Z"
                fill="#E11D89"
                filter="url(#splash-star-glow)"
              />
              <path
                d="m62 53 2.5 6.5 6 2-6 2.5-2.5 6.5-2.5-6.5-6-2.5 6-2L62 53Z"
                fill="#E11D89"
                filter="url(#splash-star-glow)"
              />
              <defs>
                <filter
                  id="splash-star-glow"
                  x="-8"
                  y="-8"
                  width="88"
                  height="88"
                  colorInterpolationFilters="sRGB"
                  filterUnits="userSpaceOnUse"
                >
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
            </svg>
          </div>
          <span className="splash-wordmark font-display text-[clamp(1.35rem,5vw,2.1rem)]">
            USE CAMILE
          </span>
        </div>
      </div>

      <div
        aria-hidden="true"
        className={`splash-panel absolute inset-x-0 bottom-0 h-1/2 bg-[#050505] ${
          opening ? "translate-y-full" : "translate-y-0"
        }`}
      >
        <div
          className={`splash-laser absolute inset-x-0 top-0 h-[2px] ${
            laserActive ? "scale-x-100" : "scale-x-0"
          }`}
        />
        <div className="absolute inset-x-0 top-0 pt-3 text-center">
          <span className="splash-accessories text-[clamp(0.75rem,3vw,1.05rem)]">
            ACESSÓRIOS
          </span>
        </div>
      </div>
    </div>
  );
}
