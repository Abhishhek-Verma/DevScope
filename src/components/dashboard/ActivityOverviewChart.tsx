import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { ChartContainer } from "@/components/dashboard/ChartContainer";

interface ActivityOverviewChartProps {
  activityData: {
    name: string;
    commits: number;
    prs: number;
    issues: number;
  }[];
}

export function ActivityOverviewChart({ activityData }: ActivityOverviewChartProps) {
  return (
    <ChartContainer
      title="Weekly Activity Overview"
      description="Last 12 calendar weeks — contributions, PRs, and issues"
    >
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={activityData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="devscopeCommitsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="devscopePrsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="devscopeIssuesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
            <RechartsTooltip
              contentStyle={{
                borderRadius: "10px",
                background: "hsl(var(--popover))",
                color: "hsl(var(--popover-foreground))",
                border: "1px solid hsl(var(--border))",
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
                fontSize: "12px",
              }}
            />
            <Area
              type="monotone"
              dataKey="commits"
              name="Contributions"
              stackId="1"
              stroke="#8b5cf6"
              strokeWidth={2}
              fill="url(#devscopeCommitsGrad)"
              animationDuration={600}
            />
            <Area
              type="monotone"
              dataKey="prs"
              name="Pull Requests"
              stackId="1"
              stroke="#06b6d4"
              strokeWidth={2}
              fill="url(#devscopePrsGrad)"
              animationDuration={600}
            />
            <Area
              type="monotone"
              dataKey="issues"
              name="Issues"
              stackId="1"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#devscopeIssuesGrad)"
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-5">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-[#8b5cf6]" />
          <span className="text-xs text-muted-foreground">Contributions</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-[#06b6d4]" />
          <span className="text-xs text-muted-foreground">Pull Requests</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
          <span className="text-xs text-muted-foreground">Issues</span>
        </div>
      </div>
    </ChartContainer>
  );
}
