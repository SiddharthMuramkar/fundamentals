"use client";

import { useId, useRef, type PointerEvent } from "react";
import { optionPnl, payoffDiagramSchema, type PayoffDiagramInputs, type PayoffDiagramOutputs } from "@/lib/widget-math";
import { signedUsd, usd } from "@/lib/format";
import { useElementWidth, useTweenedArray } from "../hooks";

type Props = {
  inputs: PayoffDiagramInputs;
  outputs: PayoffDiagramOutputs;
  onPriceAtExpiryChange: (s: number) => void;
};

const H = 220;
const M = { top: 16, right: 16, bottom: 26, left: 52 };
const HIT = 22; // 44px handle hit area

/** x-axis span depends on strike and premium only, so it holds still while S_T is dragged. */
function axisMax({ strike, premium, priceAtExpiry }: PayoffDiagramInputs) {
  const base = Math.min(payoffDiagramSchema.priceAtExpiry.max, Math.max(2 * strike, strike + 3 * premium, 40));
  return Math.max(base, Math.ceil(priceAtExpiry / 10) * 10);
}

/**
 * Hand-rolled SVG hockey-stick: P&L at expiry vs S_T, shaded green above zero
 * (labelled "Gain") and red below ("Loss"). The S_T handle drags with a 44px
 * hit area; the keyboard slider beside the chart mirrors it.
 */
export function PayoffChart({ inputs, outputs, onPriceAtExpiryChange }: Props) {
  const [ref, W] = useElementWidth<HTMLDivElement>(480);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const clip = useId();
  const plotW = Math.max(40, W - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const { strike, priceAtExpiry } = inputs;

  const xMax = axisMax(inputs);
  // The curve is piecewise linear with one kink at K: three points draw it exactly.
  const xs = [0, Math.min(strike, xMax), xMax];
  const ys = xs.map((s) => optionPnl({ ...inputs, priceAtExpiry: s }));
  const lo = Math.min(0, ...ys, outputs.pnl);
  const hi = Math.max(0, ...ys, outputs.pnl);
  const pad = (hi - lo) * 0.12 || 10;
  const yMin = lo - pad;
  const yMax = hi + pad;

  const sx = (s: number) => M.left + (s / xMax) * plotW;
  const sy = (v: number) => M.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;

  const target: number[] = [];
  xs.forEach((s, i) => target.push(sx(s), sy(ys[i])));
  target.push(sy(0), sx(outputs.breakEven), sx(priceAtExpiry), sy(outputs.pnl));
  const g = useTweenedArray(target);
  const [x0, y0, xk, yk, x1, y1, zero, be, cx, cy] = g;

  const line = `M${x0.toFixed(1)},${y0.toFixed(1)}L${xk.toFixed(1)},${yk.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}`;
  const area = `${line}L${x1.toFixed(1)},${zero.toFixed(1)}L${x0.toFixed(1)},${zero.toFixed(1)}Z`;
  // The flat segment is the floor (buyer's loss = premium) or ceiling (seller's gain).
  const flat = inputs.type === "call" ? `M${x0},${y0}L${xk},${yk}` : `M${xk},${yk}L${x1},${y1}`;
  const showBreakEven = outputs.breakEven >= 0 && outputs.breakEven <= xMax;

  const xStep = plotW >= 360 ? (xMax > 150 ? 50 : 20) : xMax > 150 ? 100 : 50;
  const xTicks: number[] = [];
  for (let v = 0; v <= xMax; v += xStep) xTicks.push(v);

  function dragTo(e: PointerEvent) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = ((e.clientX - rect.left) / rect.width) * W;
    const value = Math.round(((s - M.left) / plotW) * xMax);
    const { min, max } = payoffDiagramSchema.priceAtExpiry;
    onPriceAtExpiryChange(Math.max(min, Math.min(max, xMax, value)));
  }

  const description =
    `Payoff diagram: ${inputs.position === "buyer" ? "bought" : "sold"} ${inputs.type} at strike ${usd(strike)}, premium ${usd(inputs.premium)}. ` +
    `Break-even ${usd(outputs.breakEven)}. At ${usd(priceAtExpiry)} the profit or loss is ${signedUsd(outputs.pnl)}.`;

  const gainLabelY = sy(yMax) + 14;
  const lossLabelY = sy(yMin) - 6;

  return (
    <div ref={ref} className="w-full min-w-0" data-explain-target="curve:payoff">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={description}
        className="block max-w-full"
        onPointerMove={(e) => {
          if (dragging.current) dragTo(e);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onLostPointerCapture={() => (dragging.current = false)}
      >
        <defs>
          <clipPath id={`${clip}-gain`}>
            <rect x={0} y={0} width={W} height={Math.max(0, zero)} />
          </clipPath>
          <clipPath id={`${clip}-loss`}>
            <rect x={0} y={zero} width={W} height={Math.max(0, H - zero)} />
          </clipPath>
        </defs>
        <g aria-hidden="true">
          <path d={area} className="fill-green" fillOpacity={0.18} clipPath={`url(#${clip}-gain)`} />
          <path d={area} className="fill-red" fillOpacity={0.18} clipPath={`url(#${clip}-loss)`} />
          <text x={M.left + 6} y={gainLabelY} className="num fill-green text-[10px] tracking-[0.08em] uppercase">
            ▲ Gain
          </text>
          <text x={M.left + 6} y={lossLabelY} className="num fill-red text-[10px] tracking-[0.08em] uppercase">
            ▼ Loss
          </text>
          <line x1={M.left} x2={W - M.right} y1={zero} y2={zero} className="stroke-line" vectorEffect="non-scaling-stroke" />
          <text x={M.left - 8} y={zero + 4} textAnchor="end" className="num fill-faint text-[10px]">
            $0
          </text>
          {xTicks.map((v) => (
            <text key={v} x={sx(v)} y={H - 8} textAnchor="middle" className="num fill-faint text-[10px]">
              {`$${v}`}
            </text>
          ))}
          <path d={line} fill="none" strokeWidth={2} className="stroke-blue" vectorEffect="non-scaling-stroke" />
          <path d={flat} fill="none" strokeWidth={10} stroke="transparent" data-explain-target="segment:floor" />
          <line
            x1={sx(strike)}
            x2={sx(strike)}
            y1={M.top}
            y2={M.top + plotH}
            strokeDasharray="2 4"
            className="stroke-rule"
            vectorEffect="non-scaling-stroke"
          />
          <text x={sx(strike)} y={M.top + 2} textAnchor="middle" className="num fill-muted text-[10px]">
            K
          </text>
          {showBreakEven ? (
            <g data-explain-target="point:breakeven">
              <circle cx={be} cy={zero} r={4} className="fill-paper stroke-ink-2" strokeWidth={1.5} />
              <text x={be} y={zero + (outputs.pnl >= 0 && inputs.position === "buyer" ? 16 : -8)} textAnchor="middle" className="num fill-ink-2 text-[10px]">
                {`BE ${usd(outputs.breakEven)}`}
              </text>
            </g>
          ) : null}
          <line x1={cx} x2={cx} y1={cy} y2={zero} strokeDasharray="2 3" className="stroke-line" vectorEffect="non-scaling-stroke" />
        </g>
        <g
          data-testid="st-handle"
          data-explain-target="point:current"
          aria-hidden="true"
          style={{ cursor: "ew-resize", touchAction: "none" }}
          onPointerDown={(e) => {
            svgRef.current?.setPointerCapture(e.pointerId);
            dragging.current = true;
            dragTo(e);
          }}
        >
          <circle cx={cx} cy={cy} r={HIT} fill="transparent" />
          <circle
            cx={cx}
            cy={cy}
            r={7}
            className={outputs.pnl > 0 ? "fill-green" : outputs.pnl < 0 ? "fill-red" : "fill-ink-2"}
            stroke="var(--paper)"
            strokeWidth={2}
          />
        </g>
      </svg>
    </div>
  );
}
