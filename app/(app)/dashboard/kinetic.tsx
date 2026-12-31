"use client";

import { useEffect, useState } from "react";

export function KineticText({
  text,
  accentWord,
  className = "",
}: {
  text: string;
  accentWord?: string;
  className?: string;
}) {
  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span className={className} aria-label={text}>
      {words.map((word, wIdx) => {
        const isAccent = accentWord && word.replace(/[.,!?]/g, "").toLowerCase() === accentWord.toLowerCase();
        return (
          <span key={wIdx} className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, cIdx) => {
              const delay = Math.min(charIndex * 18, 520);
              charIndex += 1;
              return (
                <span
                  key={cIdx}
                  aria-hidden="true"
                  style={{ animationDelay: `${delay}ms` }}
                  className={`hf-char ${
                    isAccent
                      ? "bg-gradient-to-r from-[var(--accent)] via-[var(--highlight)] to-[var(--accent-2)] bg-clip-text text-transparent"
                      : ""
                  }`}
                >
                  {ch}
                </span>
              );
            })}
            {wIdx < words.length - 1 && <span aria-hidden="true">&nbsp;</span>}
          </span>
        );
      })}
    </span>
  );
}

export function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || value === 0) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const duration = 520;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className="tabular-nums">{display}</span>;
}

export function LiveCountdown({ targetIso }: { targetIso: string }) {
  const [parts, setParts] = useState<{
    d: number;
    h: number;
    m: number;
    s: number;
    past: boolean;
    overdue: boolean;
  } | null>(null);

  useEffect(() => {
    const targetMs = Date.parse(targetIso);
    const compute = () => {
      const diff = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diff <= 0) {
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
        setParts({ d: 0, h: 0, m: 0, s: 0, past: true, overdue: targetIso.slice(0, 10) < today });
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      setParts({ d, h, m, s, past: false, overdue: false });
    };
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!parts) {
    return (
      <span className="font-display text-lg font-bold tabular-nums text-[var(--muted)]">
        --d : --h : --m
      </span>
    );
  }

  if (parts.past) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-500">
        {parts.overdue ? "Overdue" : "Due today"}
      </span>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex flex-wrap items-center gap-1.5 font-display tabular-nums" aria-label="Countdown to nearest deadline">
      {[
        [parts.d, "d"],
        [pad(parts.h), "h"],
        [pad(parts.m), "m"],
        [pad(parts.s), "s"],
      ].map(([val, unit]) => (
        <div
          key={String(unit)}
          className="flex items-baseline gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--card-muted)]/80 px-2 py-1"
        >
          <span key={String(val)} className="hf-countdown-tick text-sm font-extrabold text-[var(--fg)] sm:text-base">
            {val}
          </span>
          <span className="text-[10px] font-semibold uppercase text-[var(--accent)]">{unit}</span>
        </div>
      ))}
    </div>
  );
}
