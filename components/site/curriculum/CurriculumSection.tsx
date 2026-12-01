import { loadLessonCatalog } from "@/lib/lessons/catalog";
import { CurriculumBoard } from "./CurriculumBoard";

/** Server side: reads the Lesson Plans at build time and hands plain data to the client board. */
export function CurriculumSection() {
  const lessons = loadLessonCatalog();
  return (
    <section id="curriculum" aria-label="Curriculum Board" className="scroll-mt-16 border-t border-rule">
      <CurriculumBoard lessons={lessons} />
    </section>
  );
}
