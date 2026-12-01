import { Fragment } from "react";

// A numeral run: optional sign/currency, digits with separators, optional %.
const NUMERAL = /([±+−-]?\$?\d[\d,]*(?:\.\d+)?%?)/;

/**
 * Renders `text` with every numeral run set in tabular mono numerals (`.num`).
 * One wrapping span, so a flex parent sees a single item (keeps the accessible name unspaced).
 */
export function Numerals({ children }: { children: string }) {
  return (
    <span>
      {children.split(NUMERAL).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="num">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}
