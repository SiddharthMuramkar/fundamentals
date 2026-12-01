import type { Metadata } from "next";
import { Nav } from "@/components/site/Nav";
import { PrimitivesShowcase } from "./PrimitivesShowcase";

export const metadata: Metadata = {
  title: "Design system · Foundations of Finance",
  robots: { index: false, follow: false },
};

/** Internal specimen page for the shared primitives; also the Playwright seam for them. */
export default function DesignSystemPage() {
  return (
    <>
      <Nav />
      <main className="container-page section-y">
        <PrimitivesShowcase />
      </main>
    </>
  );
}
