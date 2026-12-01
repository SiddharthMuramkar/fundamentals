import { Hero } from "@/components/site/Hero";
import { Nav } from "@/components/site/Nav";
import { WidgetPlayground } from "@/components/playground/WidgetPlayground";
import { CurriculumSection } from "@/components/site/curriculum/CurriculumSection";

/*
 * Section anchors are placeholders until their tickets land:
 * #how-it-works.
 */
export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <section id="how-it-works" aria-label="How it works" className="scroll-mt-16" />
        <section id="widgets" aria-labelledby="widgets-heading" className="scroll-mt-16 border-t border-rule">
          <WidgetPlayground />
        </section>
        <CurriculumSection />
      </main>
    </>
  );
}
