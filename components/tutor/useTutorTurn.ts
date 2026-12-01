"use client";

import { useEffect, useRef, useState } from "react";
import type { TutorRequest, TutorSource, TutorTrigger, TutorTurn } from "@/lib/tutor/source";
import { spokenTurnText } from "@/lib/tutor/turn-text";
import type { TranscriptEntry } from "./Transcript";

type Options = {
  source: TutorSource | null;
  /** Builds the request when a Turn starts (take the Widget Snapshot here). */
  buildRequest: (trigger: TutorTrigger) => TutorRequest;
  /** Runs once a Turn finishes streaming (e.g. apply its Stage operations). */
  onTurn?: (turn: TutorTurn) => void;
  initialItems?: () => TranscriptEntry[];
  /** True when a Turn starts on mount, so nothing is clickable before it. */
  initiallyStreaming?: boolean;
};

/**
 * The tutor Turn loop shared by the hero and the Lesson screen: one Turn at a
 * time, nothing queued (#3). Streams text into the transcript, announces the
 * finished Turn, and aborts on unmount. An `enter` Turn restarts the transcript.
 */
export function useTutorTurn({ source, buildRequest, onTurn, initialItems, initiallyStreaming = false }: Options) {
  const [items, setItems] = useState<TranscriptEntry[]>(() => initialItems?.() ?? []);
  const [streaming, setStreaming] = useState(initiallyStreaming);
  const [announcement, setAnnouncement] = useState("");
  const streamingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      abortRef.current = null;
      // Free the slot now: a remount (e.g. Strict Mode) may start a Turn before the abort settles.
      streamingRef.current = false;
    },
    [],
  );

  async function startTurn(trigger: TutorTrigger, learnerText?: string) {
    if (!source || streamingRef.current) return;
    streamingRef.current = true;
    setStreaming(true);
    const detour = trigger.kind === "detour";
    const request = buildRequest(trigger);
    const pending: TranscriptEntry[] = [
      ...(learnerText ? [{ kind: "learner" as const, text: learnerText, detour }] : []),
      { kind: "tutor", text: "", detour },
    ];
    setItems((xs) => (trigger.kind === "enter" ? pending : [...xs, ...pending]));
    const setLast = (text: string) => setItems((xs) => [...xs.slice(0, -1), { ...(xs.at(-1) as TranscriptEntry), text }]);
    const ctl = new AbortController();
    abortRef.current = ctl;
    let turn: TutorTurn;
    try {
      turn = await source.send(request, { signal: ctl.signal, onText: setLast });
    } catch {
      // Aborted on unmount (the cleanup already freed the slot), or the source failed: free it.
      if (abortRef.current === ctl) streamingRef.current = false;
      return;
    }
    setLast(turn.text);
    onTurn?.(turn);
    setAnnouncement(spokenTurnText(turn.text));
    streamingRef.current = false;
    setStreaming(false);
  }

  return { items, streaming, announcement, startTurn };
}
