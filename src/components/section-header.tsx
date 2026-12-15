import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeader({
  title,
  description,
  eyebrow,
  as = "h2",
  className,
}: SectionHeaderProps) {
  const Heading = as;

  return (
    <div className={cn("space-y-2", className)}>
      {eyebrow ? <Badge variant="accent">{eyebrow}</Badge> : null}
      <Heading className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {title}
      </Heading>
      {description ? (
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}
