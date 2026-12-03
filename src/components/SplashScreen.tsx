import { useEffect, useState } from "react";

export function SplashScreen() {
  const isAdmin =
    typeof window !== "undefined" &&
    window.location.pathname.startsWith("/admin");

  const [phase, setPhase] = useState<"intro" | "laser" | "split" | "done">(
    isAdmin ? "done" : "intro"
  );

  useEffect(() => {
    if (isAdmin) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // 1. Entrada suave da marca (0ms -> 550ms)
    const tLaser = setTimeout(() => setPhase("laser"), 550);
    // 2. Feixe pink risca o traço fino (550ms -> 1150ms)
    const tSplit = setTimeout(() => setPhase("split"), 1150);
    // 3. Duas metades deslizam abrindo a vitrine (1150ms -> 2050ms)
    const tDone = setTimeout(() => {
      setPhase("done");
      document.body.style.overflow = prevOverflow;
    }, 2050);

    return () => {
      clearTimeout(tLaser);
      clearTimeout(tSplit);
      clearTimeout(tDone);
      document.body.style.overflow = prevOverflow;
    };
  }, [isAdmin]);

  if (phase === "done") return null;

  const isLaserOrSplit = phase === "laser" || phase === "split";
  const isSplitting = phase === "split";

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden select-none"
    >
      {/* ================= PAINEL SUPERIOR (Sobe ao abrir) ================= */}
      <div
        style={{
          transform: isSplitting ? "translateY(-100%)" : "translateY(0%)",
          transition: "transform 850ms cubic-bezier(0.76, 0, 0.24, 1)",
        }}
        className="absolute top-0 left-0 right-0 h-1/2 bg-[#050505] flex flex-col items-center justify-end pb-4 sm:pb-5 overflow-hidden"
      >
        <div
          className={`flex flex-col items-end transition-all duration-500 ease-out ${
            phase === "intro" ? "opacity-100 scale-100" : "opacity-100 scale-100"
          }`}
        >
          {/* Símbolo quadrado deslocado à direita, fiel à logo */}
          <div className="mb-2 sm:mb-3 mr-1 sm:mr-2 transition-all duration-700">
            <svg
              viewBox="0 0 100 100"
              className="w-16 h-16 sm:w-20 sm:h-20 overflow-visible"
              fill="none"
            >
              {/* Moldura com cantos opostos arredondados */}
              <path
                d="M 16 14 H 58 Q 86 14 86 42 V 84 H 44 Q 16 84 16 56 Z"
                stroke="#D91A80"
                strokeWidth="1.6"
                className="transition-opacity duration-500"
              />
              {/* Estrela superior esquerda */}
              <path
                d="M 16 2 C 16 10 10 14 2 14 C 10 14 16 18 16 26 C 16 18 22 14 30 14 C 22 14 16 10 16 2 Z"
                fill="#E61E8C"
                style={{
                  filter: "drop-shadow(0 0 6px rgba(230, 30, 140, 0.85))",
                }}
              />
              {/* Estrela inferior direita */}
              <path
                d="M 86 72 C 86 80 80 84 72 84 C 80 84 86 88 86 96 C 86 88 92 84 100 84 C 92 84 86 80 86 72 Z"
                fill="#E61E8C"
                style={{
                  filter: "drop-shadow(0 0 6px rgba(230, 30, 140, 0.85))",
                }}
              />
            </svg>
          </div>

          {/* Escrita USE CAMILE */}
          <h1
            style={{
              fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
            }}
            className="text-[2.1rem] sm:text-5xl md:text-6xl font-normal tracking-[0.14em] text-[#B8A498] leading-none px-4"
          >
            USE CAMILE
          </h1>
        </div>

        {/* Metade superior do feixe fino na base do painel superior */}
        <div
          style={{
            transform: isLaserOrSplit ? "scaleX(1)" : "scaleX(0)",
            transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[260px] sm:w-[440px] h-[1.5px] origin-left bg-gradient-to-r from-transparent via-[#E61E8C] to-transparent shadow-[0_0_10px_1px_rgba(230,30,140,0.85)]"
        />
      </div>

      {/* ================= PAINEL INFERIOR (Desce ao abrir) ================= */}
      <div
        style={{
          transform: isSplitting ? "translateY(100%)" : "translateY(0%)",
          transition: "transform 850ms cubic-bezier(0.76, 0, 0.24, 1)",
        }}
        className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#050505] flex flex-col items-center justify-start pt-4 sm:pt-5 overflow-hidden"
      >
        {/* Metade inferior do feixe fino no topo do painel inferior */}
        <div
          style={{
            transform: isLaserOrSplit ? "scaleX(1)" : "scaleX(0)",
            transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[260px] sm:w-[440px] h-[1.5px] origin-left bg-gradient-to-r from-transparent via-[#E61E8C] to-transparent shadow-[0_0_10px_1px_rgba(230,30,140,0.85)]"
        />

        {/* Subtítulo ACESSÓRIOS */}
        <p
          style={{
            fontFamily: "'Montserrat', 'Inter', sans-serif",
          }}
          className="text-xs sm:text-base font-light tracking-[0.32em] text-[#B8A498] uppercase pl-[0.32em]"
        >
          ACESSÓRIOS
        </p>
      </div>
    </div>
  );
}

export default SplashScreen;
