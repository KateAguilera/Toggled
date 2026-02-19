import { cn } from "@/lib/utils";

interface PageShellProps {
  children: React.ReactNode;
  variant?: "default" | "narrow";
  className?: string;
}

export function PageShell({ children, variant = "default", className }: PageShellProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-6 py-8",
        variant === "default" ? "max-w-6xl" : "max-w-4xl",
        className
      )}
    >
      {children}
    </div>
  );
}
