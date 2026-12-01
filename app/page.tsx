import { Hero } from "@/components/site/Hero";
import { Nav } from "@/components/site/Nav";
import { WidgetPlayground } from "@/components/playground/WidgetPlayground";
import { SlideIndexProvider } from "@/components/ui";
import { pickSlides } from "@/lib/slides/load";
import { CurriculumSection } from "@/components/site/curriculum/CurriculumSection";
import { HowItWorks } from "@/components/site/how-it-works/HowItWorks";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <section id="widgets" aria-labelledby="widgets-heading" className="scroll-mt-16 border-t border-rule">
          <SlideIndexProvider slides={pickSlides({ session: 7 })}>
            <WidgetPlayground />
          </SlideIndexProvider>
        </section>
        <CurriculumSection />
      </main>
    </>
  );
}
