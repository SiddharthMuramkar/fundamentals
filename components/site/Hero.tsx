import { ButtonLink } from "@/components/ui";
import { getLesson } from "@/lib/lessons/catalog";
import { collapseStepTypes } from "@/lib/lessons/steps";
import { pickSlides } from "@/lib/slides/load";
import { HeroWindow } from "./hero/HeroWindow";

/** Editorial hero copy above the live Lesson 7 product window. */
export function Hero() {
  const lesson = getLesson(7)!;
  return (
    <>
      <HeroCopy />
      <HeroWindow
        title={`Lesson ${lesson.lesson} · ${lesson.title}`}
        stepGroups={collapseStepTypes(lesson.steps)}
        slides={pickSlides({ session: 7 })}
      />
    </>
  );
}

function HeroCopy() {
  return (
    <section aria-labelledby="hero-heading" className="container-page pt-[clamp(3rem,8vw,7rem)] pb-[clamp(2.5rem,6vw,5rem)]">
      <p className="num text-xs tracking-[0.14em] text-muted uppercase">
        12 Sessions · Aswath Damodaran · Interactive Tutor
      </p>
      <h1 id="hero-heading" className="display mt-6 text-hero font-semibold text-balance">
        <span className="block">Understand finance.</span> <span className="block text-muted">Don&rsquo;t memorize it.</span>
      </h1>
      <p className="mt-8 max-w-[38rem] text-lg text-ink-2">
        Work through Damodaran&rsquo;s course with a tutor that explains each idea in plain language, cited to the
        Slide it comes from. Beside it, a live Stage puts real financial instruments in your hands, so you move the
        numbers and watch the idea happen.
      </p>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <ButtonLink href="/lesson/1">Start learning free</ButtonLink>
        <ButtonLink href="/#widgets" variant="ghost">
          Explore the <span className="num">12</span> Widgets
        </ButtonLink>
      </div>
      <p className="mt-6 text-sm text-muted">No formulas up front · Every answer cited to the Slide</p>
    </section>
  );
}
