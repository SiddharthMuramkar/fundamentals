"use client";

import { useEffect, useMemo, useState, type PointerEvent } from "react";
import { CitationPill, Slider } from "@/components/ui";
import { SPECIMEN_INSIGHTS } from "@/lib/auth/specimen";
import { pct, usd } from "@/lib/format";
import { bondPrice, samplePriceYieldCurve } from "@/lib/widget-math/bond";

/** The bond from Slides 7.3–7.5: 3% coupon, 10 years, $1,000 face. */
const BOND = { coupon: 0.03, face: 1000, maturity: 10 } as const;
const Y_MIN = 0.005;
const Y_MAX = 0.08;
const W = 320;
const H = 160;
const PAD = 12;

const ROTATE_MS = 9000;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Sign-in specimen: mini convexity curve, rotating Damodaran insight, progress snapshot. */
export function SpecimenPanel() {
  const [y, setY] = useState(0.025);
  const [insight, setInsight] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  const curve = useMemo(() => samplePriceYieldCurve({ ...BOND, from: Y_MIN, to: Y_MAX, points: 48 }), []);
  const pMax = curve[0].price;
  const pMin = curve[curve.length - 1].price;
  const sx = (yy: number) => PAD + ((yy - Y_MIN) / (Y_MAX - Y_MIN)) * (W - 2 * PAD);
  const sy = (p: number) => PAD + ((pMax - p) / (pMax - pMin)) * (H - 2 * PAD);
  const path = curve.map((pt, i) => `${i ? "L" : "M"}${sx(pt.yield).toFixed(1)},${sy(pt.price).toFixed(1)}`).join(" ");
  const price = bondPrice({ ...BOND, yield: y });

  useEffect(() => {
    if (reduced || paused) return;
    const t = window.setInterval(() => setInsight((i) => (i + 1) % SPECIMEN_INSIGHTS.length), ROTATE_MS);
    return () => window.clearInterval(t);
  }, [reduced, paused]);

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width) * (W / (W - 2 * PAD)) - PAD / (W - 2 * PAD)));
    setY(Math.round((Y_MIN + frac * (Y_MAX - Y_MIN)) * 400) / 400); // 0.25% steps
  }

  const current = SPECIMEN_INSIGHTS[insight];

  return (
    <aside
      aria-label="Lesson 7 preview"
      className="flex min-w-0 flex-col justify-center gap-8 border-t border-rule bg-frame px-4 py-10 sm:px-8 lg:border-t-0 lg:border-l lg:px-12 xl:px-16"
    >
      <p className="num text-xs tracking-[0.12em] text-muted uppercase">Lesson 7 · Valuing a Contractual Claim</p>

      <figure className="flex min-w-0 flex-col gap-3 rounded-xl border border-rule bg-paper p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <figcaption className="text-sm text-ink-2">Price vs yield · <span className="num">3%</span> coupon, <span className="num">10y</span></figcaption>
          <p className="num text-lg text-ink" data-testid="specimen-price" aria-live="polite">
            {usd(price)}
          </p>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none"
          role="img"
          aria-label={`Convex price–yield curve; at ${pct(y)} the bond is worth ${usd(price)}`}
          onPointerMove={onPointerMove}
        >
          <line x1={PAD} x2={W - PAD} y1={sy(BOND.face)} y2={sy(BOND.face)} stroke="var(--rule)" strokeDasharray="3 4" />
          <path d={path} fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" />
          <line x1={sx(y)} x2={sx(y)} y1={PAD} y2={H - PAD} stroke="var(--line)" />
          <circle
            cx={sx(y)}
            cy={sy(price)}
            r="5"
            fill="var(--paper)"
            stroke="var(--blue)"
            strokeWidth="2"
            className="transition-[cx,cy] duration-200 ease-out-expo"
          />
        </svg>
        <Slider
          label="Yield"
          value={y}
          min={Y_MIN}
          max={Y_MAX}
          step={0.0025}
          onChange={setY}
          valueText={(v) => `${(v * 100).toFixed(2)} percent`}
          format={(v) => pct(v)}
        />
      </figure>

      <div
        role="group"
        aria-label="Damodaran insight"
        className="flex min-w-0 flex-col gap-3"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <blockquote className="display text-xl leading-snug font-medium tracking-[-0.01em] text-ink sm:text-2xl">
          “{current.text}”
        </blockquote>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>Aswath Damodaran</span>
          <CitationPill slide={current.slide} />
          <button
            type="button"
            onClick={() => setInsight((i) => (i + 1) % SPECIMEN_INSIGHTS.length)}
            className="ml-auto min-h-11 rounded-full px-3 text-sm text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            Next insight
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="num text-sm text-ink-2">Lesson 7 · Step 4 of 12 · Yield to maturity</p>
        <div className="h-1 overflow-hidden rounded-full bg-wash" aria-hidden="true">
          <div className="h-full w-1/3 rounded-full bg-blue" />
        </div>
      </div>
    </aside>
  );
}
