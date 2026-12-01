import { Hero } from "@/components/site/Hero";
import { Nav } from "@/components/site/Nav";

/*
 * Section anchors are placeholders until their tickets land:
 * #how-it-works, #widgets (Widget Playground), #curriculum (Curriculum Board).
 */
export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <section id="how-it-works" aria-label="How it works" className="scroll-mt-16" />
        <section id="widgets" aria-label="Widget Playground" className="scroll-mt-16" />
        <section id="curriculum" aria-label="Curriculum Board" className="scroll-mt-16" />
      </main>
    </>
  );
}
