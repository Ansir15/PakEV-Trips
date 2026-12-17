import { Suspense } from "react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCallbackClient } from "@/features/garage/components/auth-callback-client";

export default function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6">
        <Suspense fallback={<Skeleton className="mx-auto h-36 max-w-md rounded-2xl" />}>
          <AuthCallbackClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
