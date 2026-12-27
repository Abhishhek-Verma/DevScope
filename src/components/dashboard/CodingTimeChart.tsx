import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { Flame, Trophy, Calendar, Clock } from "lucide-react";
import { ChartContainer } from "@/components/dashboard/ChartContainer";

export interface ActivityInsights {
  currentStreak: number;
  longestStreak: number;
  mostActiveDay: string;
  peakHour: string | null;
}

interface CodingTimeChartProps {
  timeData: {
    name: string;
    hours: number;
    total?: number;
  }[];
  insights?: ActivityInsights;
}

export function CodingTimeChart({ timeData, insights }: CodingTimeChartProps) {
  return (
    <ChartContainer
      title="Activity Rhythm & Streaks"
      description="Real average contributions by weekday and coding streaks (last 12 months)"
    >
      {insights && (
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-md bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-orange-500" />
              <span>Current Streak</span>
            </div>
            <div className="text-base font-semibold">{insights.currentStreak}d</div>
          </div>
          <div className="rounded-md bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Trophy className="h-3.5 w-3.5 text-yellow-500" />
              <span>Longest Streak</span>
            </div>
            <div className="text-base font-semibold">{insights.longestStreak}d</div>
          </div>
          <div className="rounded-md bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span>Peak Day</span>
            </div>
            <div className="text-base font-semibold">{insights.mostActiveDay}</div>
          </div>
          <div className="rounded-md bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              <span>Peak Hour</span>
            </div>
            <div className="text-base font-semibold">{insights.peakHour || "N/A"}</div>
          </div>
        </div>
      )}
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={timeData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="name" />
            <YAxis />
            <RechartsTooltip
              formatter={(value, _name, item) => [
                `${value} avg/day (${item?.payload?.total ?? 0} total)`,
                "Contributions",
              ]}
              contentStyle={{
                borderRadius: "8px",
                background: "rgba(255, 255, 255, 0.95)",
                color: "#111827",
                boxShadow: "0 4px 10px rgba(0, 0, 0, 0.1)",
              }}
            />
            <Bar dataKey="hours" fill="#8b5cf6" radius={[4, 4, 0, 0]} animationDuration={600} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartContainer>
  );
}
