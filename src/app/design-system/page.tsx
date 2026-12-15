import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system-showcase";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { COPY } from "@/content/copy";

export const metadata: Metadata = {
  title: `${COPY.designSystem.title} — ${COPY.app.name}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <DesignSystemShowcase />
      </main>
      <Footer />
    </div>
  );
}
