import { describe, expect, it } from "vitest";
import { afterTurn, commitInputs, formatLogEntry, SNAPSHOT_LOG_CAP, startSnapshotLog, toSnapshot } from "@/lib/tutor/snapshot";
import { BOND_PRICER_DEFAULTS, BOND_PRICER_INPUT_LABELS, bondPricerSchema } from "@/lib/widget-math";

const base = { ...BOND_PRICER_DEFAULTS };

describe("Widget Snapshot change log (mirrors #3 /log)", () => {
  it("logs one entry per changed input with from -> to, and moves the baseline", () => {
    let s = startSnapshotLog(base);
    s = commitInputs(s, { ...base, rf: 0.03 });
    s = commitInputs(s, { ...base, rf: 0.03, maturity: 5 });
    expect(s.log).toEqual([
      { input: "rf", from: 0.02, to: 0.03 },
      { input: "maturity", from: 10, to: 5 },
    ]);
    expect(s.dropped).toBe(0);
  });

  it("logs nothing when the settled inputs equal the baseline", () => {
    const s = commitInputs(startSnapshotLog(base), { ...base });
    expect(s.log).toEqual([]);
  });

  it("tags tutor-made changes", () => {
    const s = commitInputs(startSnapshotLog(base), { ...base, shock: 0.01 }, "tutor");
    expect(s.log).toEqual([{ input: "shock", from: 0, to: 0.01, by: "tutor" }]);
  });

  it("keeps the last 10 entries and counts the dropped ones", () => {
    let s = startSnapshotLog(base);
    for (let i = 1; i <= 13; i++) s = commitInputs(s, { ...base, rf: 0.02 + i / 1000 });
    expect(SNAPSHOT_LOG_CAP).toBe(10);
    expect(s.log).toHaveLength(10);
    expect(s.dropped).toBe(3);
    expect(s.log[0]).toEqual({ input: "rf", from: 0.023, to: 0.024 });
    expect(s.log.at(-1)!.to).toBe(0.033);
  });

  it("clears log and dropped count after a tutor Turn, keeping the baseline", () => {
    let s = commitInputs(startSnapshotLog(base), { ...base, rf: 0.03 });
    s = afterTurn(s);
    expect(s.log).toEqual([]);
    expect(s.dropped).toBe(0);
    expect(commitInputs(s, { ...base, rf: 0.035 }).log).toEqual([{ input: "rf", from: 0.03, to: 0.035 }]);
  });

  it("builds the TutorSource snapshot: inputs + log, never outputs", () => {
    const s = commitInputs(startSnapshotLog(base), { ...base, rf: 0.03 });
    const snap = toSnapshot(s, { widget: "bond-pricer", stageVersion: 2, inputs: { ...base, rf: 0.03 } });
    expect(snap).toEqual({
      widget: "bond-pricer",
      stageVersion: 2,
      inputs: { ...base, rf: 0.03 },
      log: [{ input: "rf", from: 0.02, to: 0.03 }],
      dropped: 0,
    });
  });
});

describe("formatLogEntry (readout text)", () => {
  const fmt = { schema: bondPricerSchema, labels: BOND_PRICER_INPUT_LABELS };

  it("formats rates as percent with the Widget's input label", () => {
    expect(formatLogEntry({ input: "rf", from: 0.02, to: 0.03 }, fmt)).toBe("yield: 2.00% → 3.00%");
  });

  it("formats years and enums, and marks tutor changes", () => {
    expect(formatLogEntry({ input: "maturity", from: 10, to: 5 }, fmt)).toBe("maturity: 10y → 5y");
    expect(formatLogEntry({ input: "rating", from: "none", to: "BBB", by: "tutor" }, fmt)).toBe("rating: none → BBB (tutor)");
  });
});
