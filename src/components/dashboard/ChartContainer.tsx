import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReactNode } from "react";

interface ChartContainerProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function ChartContainer({
  title,
  description,
  children,
  className = "",
  action,
}: ChartContainerProps) {
  return (
    <Card
      className={`overflow-hidden border-border/60 transition-colors duration-200 hover:border-primary/30 ${className}`}
    >
      <CardHeader className="flex flex-col gap-2 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold tracking-tight">{title}</CardTitle>
          {description && (
            <CardDescription className="mt-0.5 text-xs">{description}</CardDescription>
          )}
        </div>
        {action && <div className="flex flex-wrap items-center gap-1.5">{action}</div>}
      </CardHeader>
      <CardContent>
        <div className="h-full w-full overflow-hidden">{children}</div>
      </CardContent>
    </Card>
  );
}
