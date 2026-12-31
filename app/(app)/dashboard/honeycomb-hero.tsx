"use client";

import { useRef, useState } from "react";

const cells = [
  { x: 0, y: -42, z: 34, size: "h-14 w-16", kind: "violet", delay: "0s" },
  { x: -50, y: -14, z: 16, size: "h-12 w-14", kind: "slate", delay: "0.6s" },
  { x: 50, y: -14, z: 22, size: "h-12 w-14", kind: "sky", delay: "1.1s" },
  { x: -26, y: 28, z: 28, size: "h-13 w-15", kind: "gold", delay: "0.3s" },
  { x: 26, y: 28, z: 18, size: "h-13 w-15", kind: "violet", delay: "1.5s" },
  { x: 0, y: 58, z: 10, size: "h-10 w-12", kind: "slate", delay: "0.9s" },
] as const;

export default function HoneycombHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 6, ry: -8 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 16).toFixed(2)),
      ry: Number((nx * 20).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 6, ry: -8 });

  return (
    <div
      ref={containerRef}
      onPointerMove={handleMove}
      onPointerLeave={resetTilt}
      aria-hidden="true"
      className="relative hidden h-52 w-52 shrink-0 select-none items-center justify-center lg:flex"
      style={{ perspective: "900px" }}
    >
      <div className="pointer-events-none absolute inset-6 rounded-full bg-[var(--accent)]/15 blur-3xl" />

      <div
        className="relative flex h-full w-full items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {cells.map((cell, idx) => {
          const outerClass =
            cell.kind === "violet"
              ? "bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] shadow-[0_10px_24px_rgba(139,92,246,0.28)]"
              : cell.kind === "sky"
                ? "bg-gradient-to-br from-[#38bdf8] to-[#0284c7] shadow-[0_10px_24px_rgba(56,189,248,0.22)]"
                : cell.kind === "gold"
                  ? "bg-gradient-to-br from-[#ffb000] to-[#f59e0b] shadow-[0_10px_22px_rgba(255,176,0,0.25)]"
                  : "bg-[var(--card-muted)] border border-[var(--line)] shadow-[0_8px_20px_rgba(11,13,23,0.25)]";

          const innerClass =
            cell.kind === "slate" ? "bg-[var(--accent)]/15" : "bg-[#0b0d17]/15";

          return (
            <div
              key={idx}
              className="absolute flex items-center justify-center"
              style={{
                transform: `translate3d(${cell.x}px, ${cell.y}px, ${cell.z}px)`,
                transformStyle: "preserve-3d",
              }}
            >
              <div
                className={`hf-hex-float hex ${cell.size} flex items-center justify-center transition-transform duration-300 ${outerClass}`}
                style={{ animationDelay: cell.delay }}
              >
                <div className={`hex h-[78%] w-[78%] ${innerClass}`} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
