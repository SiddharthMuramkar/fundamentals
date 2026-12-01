import type { SlideRef } from "@/lib/slides/parse";

/**
 * Input schema vocabulary shared by every Widget. The same ranges drive the
 * UI controls now and server-side clamping later (ADR 0001).
 */

export type NumberField = {
  type: "number";
  min: number;
  max: number;
  step: number;
  /** "rate" values are decimals shown as percent. */
  unit?: "rate" | "years" | "currency";
  /** Discrete choices the UI offers, all inside [min, max]. */
  options?: readonly number[];
};

export type EnumField<T extends string | number = string | number> = {
  type: "enum";
  options: readonly T[];
};

export type BooleanField = { type: "boolean" };

/** A bounded list of records, e.g. a cash-flow stream's parts. */
export type ListField = {
  type: "list";
  maxItems: number;
  item: Record<string, NumberField | EnumField>;
};

export type InputField = NumberField | EnumField | BooleanField | ListField;

/** A Widget's input schema: one field per input key. */
export type InputSchema<I> = { [K in keyof I]: InputField };

/** A Preset: a named fixed input set reproducing a Slide's worked example. */
export type Preset<I, E> = {
  label: string;
  /** Slide ref, e.g. "7.10". */
  slide: SlideRef;
  inputs: I;
  /** Values the Slide states; golden tests check the math reproduces them. */
  expect: E;
};
