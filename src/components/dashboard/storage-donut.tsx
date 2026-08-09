"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { bytesToGo, formatGo } from "@/lib/format";
import type { StorageUsage } from "@/types";

interface StorageDonutProps {
  usage: StorageUsage;
  limitGo: number;
}

const COLORS = { plans: "hsl(262 83% 58%)", documents: "hsl(217 91% 60%)", free: "hsl(240 4% 20%)" };

export function StorageDonut({ usage, limitGo }: StorageDonutProps) {
  const plansGo = bytesToGo(usage.plans_bytes);
  const documentsGo = bytesToGo(usage.documents_bytes);
  const usedGo = plansGo + documentsGo;
  const freeGo = Math.max(0, limitGo - usedGo);

  const data = [
    { name: "Plans", value: plansGo, color: COLORS.plans },
    { name: "Documents", value: documentsGo, color: COLORS.documents },
    { name: "Libre", value: freeGo, color: COLORS.free },
  ].filter((d) => d.value > 0);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={2} strokeWidth={0}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold">{formatGo(usage.plans_bytes + usage.documents_bytes, 1)}</span>
          <span className="text-xs text-muted-foreground">utilisés</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 w-full">
        <LegendRow color={COLORS.plans} label="Plans" value={formatGo(usage.plans_bytes)} />
        <LegendRow color={COLORS.documents} label="Documents" value={formatGo(usage.documents_bytes)} />
        <LegendRow color={COLORS.free} label="Libre" value={`${freeGo.toFixed(1)} Go`} />
      </div>
    </div>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
