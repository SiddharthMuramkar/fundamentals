import { Hero } from "@/components/site/Hero";
import { Nav } from "@/components/site/Nav";
import { WidgetPlayground } from "@/components/playground/WidgetPlayground";

/*
 * Section anchors are placeholders until their tickets land:
 * #how-it-works, #curriculum (Curriculum Board).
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
        <section id="curriculum" aria-label="Curriculum Board" className="scroll-mt-16" />
      </main>
    </>
  );
}
