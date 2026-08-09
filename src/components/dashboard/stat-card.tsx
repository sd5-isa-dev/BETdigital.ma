import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/functions";
import { formatNumber } from "@/lib/format";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  delta?: string;
  deltaTone?: "positive" | "neutral";
  iconClassName?: string;
}

export function StatCard({ icon: Icon, label, value, delta, deltaTone = "positive", iconClassName }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-5">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15", iconClassName)}>
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {typeof value === "number" ? formatNumber(value) : value}
          </p>
          {delta && (
            <p className={cn("mt-1 text-xs", deltaTone === "positive" ? "text-emerald-400" : "text-muted-foreground")}>
              {delta}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
