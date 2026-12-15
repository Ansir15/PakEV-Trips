import { COPY } from "@/content/copy";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/60 py-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-semibold text-foreground">{COPY.footer.copyright}</p>
        <p>{COPY.footer.note}</p>
      </div>
    </footer>
  );
}
