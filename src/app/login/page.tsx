import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { LoginPageClient } from "@/features/garage/components/login-page-client";
import { getAuthAdapter } from "@/server/adapters/auth";

export const metadata: Metadata = {
  title: `${COPY.loginPage.title} — ${COPY.app.name}`,
  description: COPY.loginPage.subtitle,
};

async function LoginContent() {
  const user = await getAuthAdapter().getCurrentUser();
  return <LoginPageClient initialUser={user} />;
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-12 sm:px-6"
      >
        <SectionHeader as="h1" title={COPY.loginPage.title} description={COPY.loginPage.subtitle} />
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <LoginContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
