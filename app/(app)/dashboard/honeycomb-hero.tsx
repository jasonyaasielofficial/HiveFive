"use client";

import { useRef, useState } from "react";

const cells = [
  { x: 0, y: -42, z: 34, size: "h-14 w-16", accent: true, delay: "0s" },
  { x: -50, y: -14, z: 16, size: "h-12 w-14", accent: false, delay: "0.6s" },
  { x: 50, y: -14, z: 22, size: "h-12 w-14", accent: false, delay: "1.1s" },
  { x: -26, y: 28, z: 28, size: "h-13 w-15", accent: false, delay: "0.3s" },
  { x: 26, y: 28, z: 18, size: "h-13 w-15", accent: true, delay: "1.5s" },
  { x: 0, y: 58, z: 10, size: "h-10 w-12", accent: false, delay: "0.9s" },
];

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
      rx: Number((-ny * 18).toFixed(2)),
      ry: Number((nx * 22).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 6, ry: -8 });

  return (
    <div
      ref={containerRef}
      onPointerMove={handleMove}
      onPointerLeave={resetTilt}
      aria-hidden="true"
      className="relative hidden h-52 w-56 shrink-0 select-none items-center justify-center sm:flex"
      style={{ perspective: "900px" }}
    >
      {/* Ambient honey-yellow glow */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-[#ffb000]/20 blur-3xl" />

      {/* 3D Honeycomb cluster */}
      <div
        className="relative flex h-full w-full items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {cells.map((cell, idx) => (
          <div
            key={idx}
            className="absolute flex items-center justify-center"
            style={{
              transform: `translate3d(${cell.x}px, ${cell.y}px, ${cell.z}px)`,
              transformStyle: "preserve-3d",
            }}
          >
            <div
              className={`hf-hex-float hex ${cell.size} flex items-center justify-center transition-transform duration-300 ${
                cell.accent
                  ? "bg-gradient-to-br from-[#ffb000] via-[#ffc033] to-[#ff9500] shadow-[0_12px_30px_rgba(255,176,0,0.45)]"
                  : "border border-white/15 bg-gradient-to-br from-[#272b3b]/90 to-[#181a24]/95 shadow-[0_10px_24px_rgba(0,0,0,0.4)]"
              }`}
              style={{ animationDelay: cell.delay }}
            >
              <div
                className={`hex h-[78%] w-[78%] ${
                  cell.accent ? "bg-[#101116]/15" : "bg-[#ffb000]/10"
                }`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
