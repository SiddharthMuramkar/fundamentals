"use client";

import { BOND_FACE, samplePriceYieldCurve, type BondPricerOutputs } from "@/lib/widget-math";
import { pct, signedPct, usd } from "@/lib/format";
import { useElementWidth, useTweenedArray } from "../hooks";

type Props = {
  coupon: number;
  maturity: number;
  outputs: BondPricerOutputs;
};

const H = 210;
const M = { top: 18, right: 14, bottom: 26, left: 54 };
const SAMPLES = 64;

/** Round up to a "nice" step for axis ticks. */
function niceStep(range: number, target: number) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

/**
 * Hand-rolled SVG price–yield (convexity) curve. The viewBox tracks the real
 * pixel width (ResizeObserver), so text never scales and tick density adapts.
 * Geometry tweens with rAF; callouts are pinned to points on the curve.
 */
export function PriceYieldCurve({ coupon, maturity, outputs }: Props) {
  const [ref, W] = useElementWidth<HTMLDivElement>(480);
  const plotW = Math.max(40, W - M.left - M.right);
  const plotH = H - M.top - M.bottom;

  const shock = outputs.shock;
  const reach = outputs.yield + (shock ? shock.ratesUp.yield - outputs.yield : 0);
  const xMax = Math.max(0.09, Math.ceil((reach + 0.015) * 100) / 100);
  const xMin = 0;
  const terms = { coupon, face: BOND_FACE, maturity };
  const pts = samplePriceYieldCurve({ ...terms, from: xMin, to: xMax, points: SAMPLES });
  const pHi = pts[0].price;
  const pLo = pts[SAMPLES - 1].price;
  const pad = (pHi - pLo) * 0.08 || 10;
  const yMin = Math.max(0, pLo - pad);
  const yMax = pHi + pad;

  const sx = (y: number) => M.left + ((y - xMin) / (xMax - xMin)) * plotW;
  const sy = (p: number) => M.top + (1 - (p - yMin) / (yMax - yMin)) * plotH;

  const target: number[] = [];
  for (const p of pts) target.push(sx(p.yield), sy(p.price));
  target.push(sx(outputs.yield), sy(outputs.price));
  const legs = shock ? [shock.ratesDown, shock.ratesUp] : [];
  for (const leg of legs) target.push(sx(leg.yield), sy(leg.price));

  const g = useTweenedArray(target);
  const curve: string[] = [];
  for (let i = 0; i < SAMPLES; i++) curve.push(`${i === 0 ? "M" : "L"}${g[2 * i].toFixed(1)},${g[2 * i + 1].toFixed(1)}`);
  const at = (k: number) => ({ x: g[2 * SAMPLES + 2 * k] ?? 0, y: g[2 * SAMPLES + 2 * k + 1] ?? 0 });
  const current = at(0);

  const xStepPct = plotW >= 360 ? 1 : 2;
  const xTicks: number[] = [];
  for (let v = 0; v <= Math.round(xMax * 100) + 1e-9; v += xStepPct) xTicks.push(v / 100);
  const yStep = niceStep(yMax - yMin, plotH >= 160 ? 4 : 3);
  const yTicks: number[] = [];
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) yTicks.push(v);
  const showPar = BOND_FACE > yMin && BOND_FACE < yMax;

  const label = (x: number, y: number, text: string, cls: string, key: string) => {
    const roomRight = x + 10 + text.length * 7 < W - M.right;
    return (
      <text
        key={key}
        x={roomRight ? x + 10 : x - 10}
        y={Math.max(M.top + 10, y - 10)}
        textAnchor={roomRight ? "start" : "end"}
        className={`num text-[11px] ${cls}`}
      >
        {text}
      </text>
    );
  };

  const description =
    `Price–yield curve for a ${pct(coupon)} coupon, ${maturity}-year bond. ` +
    `At ${pct(outputs.yield)} the price is ${usd(outputs.price)}.` +
    (shock
      ? ` Rates down 1%: ${signedPct(shock.ratesDown.pctChange)}. Rates up 1%: ${signedPct(shock.ratesUp.pctChange)}.`
      : "");

  return (
    <div ref={ref} className="w-full min-w-0" data-explain-target="curve:price-yield">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={description} className="block max-w-full">
        <g aria-hidden="true">
          {yTicks.map((v) => (
            <g key={`y${v}`}>
              <line x1={M.left} x2={W - M.right} y1={sy(v)} y2={sy(v)} className="stroke-rule" vectorEffect="non-scaling-stroke" />
              <text x={M.left - 8} y={sy(v) + 4} textAnchor="end" className="num fill-faint text-[10px]">
                {`$${Math.round(v).toLocaleString("en-US")}`}
              </text>
            </g>
          ))}
          {xTicks.map((v) => (
            <text key={`x${v}`} x={sx(v)} y={H - 8} textAnchor="middle" className="num fill-faint text-[10px]">
              {`${Math.round(v * 100)}%`}
            </text>
          ))}
          {showPar ? (
            <>
              <line
                x1={M.left}
                x2={W - M.right}
                y1={sy(BOND_FACE)}
                y2={sy(BOND_FACE)}
                strokeDasharray="3 4"
                className="stroke-line"
                vectorEffect="non-scaling-stroke"
              />
              <text x={W - M.right} y={sy(BOND_FACE) - 5} textAnchor="end" className="num fill-muted text-[10px]">
                Par
              </text>
            </>
          ) : null}
          <path d={curve.join("")} fill="none" strokeWidth={2} className="stroke-blue" vectorEffect="non-scaling-stroke" />
          <line
            x1={current.x}
            x2={current.x}
            y1={current.y}
            y2={M.top + plotH}
            strokeDasharray="2 3"
            className="stroke-line"
            vectorEffect="non-scaling-stroke"
          />
          {shock
            ? [
                { leg: shock.ratesDown, p: at(1), cls: "fill-green", key: "down" },
                { leg: shock.ratesUp, p: at(2), cls: "fill-red", key: "up" },
              ].map(({ leg, p, cls, key }) => (
                <g key={key}>
                  <circle cx={p.x} cy={p.y} r={4} className={cls} />
                  {label(p.x, p.y, `${key === "down" ? "▲" : "▼"} ${signedPct(leg.pctChange)}`, cls, `${key}-label`)}
                </g>
              ))
            : null}
          <circle cx={current.x} cy={current.y} r={5.5} className="fill-paper stroke-blue" strokeWidth={2} />
          {shock ? null : label(current.x, current.y, usd(outputs.price), "fill-ink", "current")}
        </g>
      </svg>
    </div>
  );
}
