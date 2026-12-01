import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonScreen } from "@/components/lesson/LessonScreen";
import { SlideIndexProvider } from "@/components/ui";
import { getLesson, loadLessonCatalog } from "@/lib/lessons/catalog";
import { pickSlides } from "@/lib/slides/load";

type Params = { n: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return loadLessonCatalog().map((l) => ({ n: String(l.lesson) }));
}

function lessonFor(n: string) {
  return /^\d+$/.test(n) ? getLesson(Number(n)) : undefined;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lesson = lessonFor((await params).n);
  return { title: lesson ? `Lesson ${lesson.lesson}: ${lesson.title} · Foundations of Finance` : "Lesson not found" };
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const lesson = lessonFor((await params).n);
  if (!lesson) notFound();
  return (
    <SlideIndexProvider slides={pickSlides({ session: lesson.lesson })}>
      <LessonScreen lesson={lesson} />
    </SlideIndexProvider>
  );
}
