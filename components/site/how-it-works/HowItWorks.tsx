import { TwoToneHeading } from "@/components/ui";
import { pickSlides } from "@/lib/slides/load";
import { HowItWorksDemos } from "./HowItWorksDemos";

/** `#how-it-works`: four interactive micro-demos of the Lesson model. */
export function HowItWorks() {
  return (
    <section id="how-it-works" aria-label="How it works" className="scroll-mt-16 border-t border-rule">
      <div className="container-page section-y">
        <TwoToneHeading id="how-it-works-heading" lead="A fixed Lesson Plan." punchline="A live Stage beside you." />
        <HowItWorksDemos slides={pickSlides({ refs: ["7.5"] })} />
      </div>
    </section>
  );
}
