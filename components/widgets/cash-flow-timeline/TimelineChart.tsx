"use client";

import type { CashFlowTimelineOutputs } from "@/lib/widget-math";
import { usd } from "@/lib/format";
import { useElementWidth, useTweenedArray } from "../hooks";

type Props = { outputs: CashFlowTimelineOutputs };

const H = 220;
const M = { top: 22, right: 8, bottom: 26, left: 8 };

/** "$1,000" / "$90.91": whole dollars when the amount is whole, else cents. */
function money(n: number) {
  return Number.isInteger(n) ? `$${n.toLocaleString("en-US")}` : usd(n);
}

/**
 * Hand-rolled SVG timeline. Each year's bar shows its future value (outline)
 * and its present value at Today (solid). A "Today" column stacks the PVs into
 * the total, so discounting visibly adds up. The viewBox tracks the measured
 * width, so labels never scale; labels drop out when bars get too narrow and
 * the breakdown table carries the numbers.
 */
export function TimelineChart({ outputs }: Props) {
  const [ref, W] = useElementWidth<HTMLDivElement>(480);
  const { flows, total } = outputs;
  const plotW = Math.max(40, W - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const slots = flows.length + 1; // Today + each year
  const slot = plotW / slots;
  const barW = Math.max(2, Math.min(56, slot * 0.62));
  const maxV = Math.max(1, total, ...flows.map((f) => f.amount));
  const sy = (v: number) => (v / maxV) * plotH;
  const cx = (i: number) => M.left + slot * (i + 0.5);
  const base = M.top + plotH;

  const target: number[] = [];
  for (const f of flows) target.push(sy(f.amount), sy(f.pv));
  target.push(sy(total));
  const g = useTweenedArray(target);
  const fvH = (i: number) => g[2 * i] ?? 0;
  const pvH = (i: number) => g[2 * i + 1] ?? 0;
  const totalH = g[2 * flows.length] ?? 0;

  const showValues = slot >= 52;
  const labelEvery = slot >= 22 ? 1 : slot >= 11 ? 5 : 10;

  // Today's stack: each flow's PV share of the total height.
  let acc = 0;
  const stack = flows.map((f, i) => {
    const h = total > 0 ? (f.pv / total) * totalH : 0;
    const seg = { i, y: base - acc - h, h };
    acc += h;
    return seg;
  });

  const description =
    `Timeline of ${flows.length} yearly cash flows. Future values total ${usd(outputs.nominal)}; ` +
    `discounted to Today they are worth ${usd(total)}.`;

  return (
    <div ref={ref} className="w-full min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={description} className="block max-w-full">
        <line x1={M.left} x2={W - M.right} y1={base} y2={base} className="stroke-line" vectorEffect="non-scaling-stroke" />

        <g data-explain-target="stat:sum">
          <title>{`Today: total present value ${usd(total)}`}</title>
          {stack.map((s) => (
            <rect
              key={s.i}
              x={cx(0) - barW / 2}
              y={s.y}
              width={barW}
              height={Math.max(0, s.h)}
              className="fill-blue"
              opacity={s.i % 2 ? 0.7 : 1}
            />
          ))}
          <text x={cx(0)} y={H - 8} textAnchor="middle" className="fill-ink text-[10px] font-medium">
            Today
          </text>
          {showValues ? (
            <text x={cx(0)} y={base - totalH - 6} textAnchor="middle" className="num fill-ink text-[11px]">
              {usd(total)}
            </text>
          ) : null}
        </g>

        {flows.map((f, i) => {
          const x = cx(i + 1) - barW / 2;
          return (
            <g key={f.t} data-explain-target={`bar:t${f.t}`}>
              <title>{`Year ${f.t}: future value ${money(f.amount)}, present value ${usd(f.pv)}`}</title>
              <rect
                x={x}
                y={base - fvH(i)}
                width={barW}
                height={fvH(i)}
                fill="none"
                strokeDasharray="3 3"
                className="stroke-faint"
                vectorEffect="non-scaling-stroke"
              />
              <rect x={x} y={base - pvH(i)} width={barW} height={pvH(i)} className="fill-blue" opacity={0.85} />
              {showValues && f.amount > 0 ? (
                <>
                  <text x={cx(i + 1)} y={base - fvH(i) - 6} textAnchor="middle" className="num fill-muted text-[10px]">
                    {money(f.amount)}
                  </text>
                  {pvH(i) > 16 ? (
                    <text x={cx(i + 1)} y={base - pvH(i) + 12} textAnchor="middle" className="num fill-on-blue text-[10px]">
                      {usd(f.pv)}
                    </text>
                  ) : null}
                </>
              ) : null}
              {f.t === 1 || f.t % labelEvery === 0 ? (
                <text x={cx(i + 1)} y={H - 8} textAnchor="middle" className="num fill-faint text-[10px]">
                  {f.t}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 border border-dashed border-faint" /> Future value (year t)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-blue" /> Present value (Today)
        </span>
      </div>
    </div>
  );
}
