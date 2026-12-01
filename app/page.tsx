import { Hero } from "@/components/site/Hero";
import { Nav } from "@/components/site/Nav";
import { CurriculumSection } from "@/components/site/curriculum/CurriculumSection";

/*
 * Section anchors are placeholders until their tickets land:
 * #how-it-works, #widgets (Widget Playground).
 */
export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <section id="how-it-works" aria-label="How it works" className="scroll-mt-16" />
        <section id="widgets" aria-label="Widget Playground" className="scroll-mt-16" />
        <CurriculumSection />
      </main>
    </>
  );
}
