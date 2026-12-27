import { Code2 } from "lucide-react";
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { ChartContainer } from "@/components/dashboard/ChartContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateLanguageData } from "./LanguageUtils";
import { GitHubLanguage } from "@/services/githubApiService";

interface LanguageChartProps {
  repositories: any[];
  languages?: GitHubLanguage[];
  isLoading: boolean;
}

export function LanguageChart({ repositories, languages, isLoading }: LanguageChartProps) {
  const languageData = languages && languages.length > 0 ? languages : calculateLanguageData(repositories);

  return (
    <ChartContainer
      title="Top Languages"
      description={
        languages?.some((l) => (l.bytes || 0) > 0)
          ? "Code volume distribution across your repositories"
          : "Distribution of programming languages in your repositories"
      }
    >
      {isLoading ? (
        <div className="flex h-[300px] items-center justify-center">
          <Skeleton className="h-[250px] w-[250px] rounded-full" />
        </div>
      ) : languageData.length === 0 ? (
        <div className="flex h-[300px] items-center justify-center">
          <div className="text-center text-muted-foreground">
            <Code2 className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No language data available</p>
            <p className="text-xs mt-1">Create repositories with code to see language distribution</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={languageData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  animationDuration={800}
                >
                  {languageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(value, name) => [`${value}%`, name]}
                  contentStyle={{
                    borderRadius: "10px",
                    background: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    border: "1px solid hsl(var(--border))",
                    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
                    fontSize: "12px",
                  }}
                />
              </RePieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            {languageData.map((lang, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: lang.color }} />
                <span className="text-xs text-muted-foreground">
                  {lang.name} ({lang.value}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ChartContainer>
  );
}
