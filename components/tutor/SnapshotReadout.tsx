import { formatLogEntry, type SnapshotFormat, type SnapshotLogEntry } from "@/lib/tutor/snapshot";

/** "What the tutor will see": input diffs since its last Turn, never outputs. */
export function SnapshotReadout({ log, dropped, format }: { log: SnapshotLogEntry[]; dropped: number; format: SnapshotFormat }) {
  return (
    <div role="group" aria-label="Widget Snapshot" data-testid="widget-snapshot" className="rounded-xl border border-dashed border-line px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span aria-hidden="true" className="text-xs tracking-[0.08em] text-muted uppercase">
          Widget Snapshot
        </span>
        <span className="text-xs text-faint">what the tutor sees</span>
      </div>
      {log.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted">No changes since the tutor&rsquo;s last turn.</p>
      ) : (
        <ul className="num mt-1.5 flex flex-col gap-0.5 text-sm text-ink-2">
          {dropped > 0 ? <li className="text-muted">+{dropped} earlier changes dropped</li> : null}
          {log.map((entry, i) => (
            <li key={i}>{formatLogEntry(entry, format)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
