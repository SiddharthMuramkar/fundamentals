"use client";

import { useState, type ReactNode } from "react";
import {
  Button,
  ButtonLink,
  Chip,
  Dialog,
  Frame,
  MetricReadout,
  Pill,
  Popover,
  SegmentedControl,
  Slider,
  Tabs,
  TwoToneHeading,
} from "@/components/ui";

function Specimen({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule py-8">
      <h2 className="num mb-4 text-xs tracking-[0.12em] text-muted uppercase">{name}</h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

const MATURITIES = [
  { value: "1", label: "1y" },
  { value: "5", label: "5y" },
  { value: "10", label: "10y" },
  { value: "30", label: "30y" },
] as const;

type Maturity = (typeof MATURITIES)[number]["value"];

export function PrimitivesShowcase() {
  const [yieldPct, setYieldPct] = useState(2);
  const [maturity, setMaturity] = useState<Maturity>("10");
  const [tab, setTab] = useState<"alpha" | "beta" | "gamma">("alpha");
  const [filter, setFilter] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex flex-col">
      <TwoToneHeading as="h1" lead="Design system." punchline="One of each, used everywhere." className="mb-12" />

      <Specimen name="Button">
        <Button>Primary</Button>
        <Button variant="ghost">Ghost</Button>
        <ButtonLink href="/" variant="ghost" size="sm">
          Link, small
        </ButtonLink>
        <Button disabled>Disabled</Button>
      </Specimen>

      <Specimen name="Pill / Chip">
        <Pill>concept</Pill>
        <Pill tone="blue">interactive</Pill>
        <Pill tone="green">+9.06%</Pill>
        <Pill tone="amber">Detour</Pill>
        <Pill tone="red">−8.18%</Pill>
        <Chip pressed={filter} onClick={() => setFilter((f) => !f)}>
          All <span className="num">12</span>
        </Chip>
        <Chip tone="amber">Wait — why does a lower coupon move more?</Chip>
      </Specimen>

      <Specimen name="SegmentedControl">
        <SegmentedControl label="Maturity" options={MATURITIES} value={maturity} onChange={setMaturity} />
      </Specimen>

      <Specimen name="Slider">
        <Slider
          className="w-full max-w-sm"
          label="Market yield"
          min={0.5}
          max={8}
          step={0.05}
          value={yieldPct}
          onChange={setYieldPct}
          valueText={(v) => `${v.toFixed(2)} percent`}
          format={(v) => `${v.toFixed(2)}%`}
        />
      </Specimen>

      <Specimen name="Tabs">
        <Tabs
          className="w-full max-w-lg"
          label="Example tabs"
          value={tab}
          onChange={setTab}
          panelClassName="py-4 text-ink-2"
          items={[
            { value: "alpha", label: "Alpha", panel: "Alpha panel" },
            { value: "beta", label: "Beta", panel: "Beta panel" },
            { value: "gamma", label: "Gamma", panel: "Gamma panel" },
          ]}
        />
      </Specimen>

      <Specimen name="Popover">
        <Popover
          label="Slide 7.5 excerpt"
          trigger={<span className="num">Slide 7.5</span>}
          triggerClassName="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-blue hover:bg-wash"
        >
          <span className="num mb-1 block text-xs text-muted">Slide 7.5</span>
          Example excerpt. Citation popovers render the verbatim Slide text here.
        </Popover>
      </Specimen>

      <Specimen name="Dialog / Drawer">
        <Button variant="ghost" onClick={() => setDialogOpen(true)}>
          Open dialog
        </Button>
        <Button variant="ghost" onClick={() => setDrawerOpen(true)}>
          Open drawer
        </Button>
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Example dialog">
          <p className="mb-4 text-ink-2">Focus stays inside until you close it.</p>
          <div className="flex gap-2">
            <Button size="sm">First</Button>
            <Button size="sm" variant="ghost">
              Second
            </Button>
          </div>
        </Dialog>
        <Dialog open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Example drawer" variant="drawer">
          <p className="text-ink-2">Slides in from the right. Escape closes it.</p>
        </Dialog>
      </Specimen>

      <Specimen name="MetricReadout">
        <MetricReadout label="Price" value="$1,089.83" size="lg" />
        <MetricReadout label="Yields −1%" value="+9.06%" tone="green" />
        <MetricReadout label="Yields +1%" value="−8.18%" tone="red" />
      </Specimen>

      <Specimen name="Frame">
        <Frame
          className="w-full"
          title="Lesson 7 · Valuing a Contractual Claim (Bonds)"
          toolbar={
            <>
              <Pill>hook</Pill>
              <Pill tone="blue">concept</Pill>
            </>
          }
        >
          <div className="p-6 text-ink-2">Product-window chrome.</div>
        </Frame>
      </Specimen>
    </div>
  );
}
