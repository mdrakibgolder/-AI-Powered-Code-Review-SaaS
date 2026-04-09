import { cn } from "@/lib/utils";

type CardProps = {
  children: React.ReactNode;
  className?: string;
};

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn("rounded-3xl border border-border/70 bg-card/70 p-6 backdrop-blur", className)}>{children}</div>
  );
}
