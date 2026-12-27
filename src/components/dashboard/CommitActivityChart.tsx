import { useState, useEffect, useMemo } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer } from "@/components/dashboard/ChartContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { GitHubAPIService, GitHubContributionDay } from "@/services/githubApiService";
import { useAuth } from "@/contexts/AuthContext";

interface CommitActivityChartProps {
  commitData: GitHubContributionDay[];
  isLoading: boolean;
}

const months = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const currentYear = new Date().getFullYear();
const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];

export function CommitActivityChart({ commitData, isLoading }: CommitActivityChartProps) {
  const { githubToken, githubData } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [yearCache, setYearCache] = useState<Record<number, GitHubContributionDay[]>>({});
  const [loadingYear, setLoadingYear] = useState(false);

  const login = githubData?.userData?.login;

  // Check whether commitData already covers the selected month/year
  const selectedMonthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;
  const coveredByDefault = useMemo(() => {
    return commitData.some((d) => d.date.startsWith(selectedMonthPrefix));
  }, [commitData, selectedMonthPrefix]);

  useEffect(() => {
    if (coveredByDefault || !login || !githubToken) return;
    if (yearCache[selectedYear]) return;

    let cancelled = false;
    setLoadingYear(true);
    const api = new GitHubAPIService(githubToken);
    api
      .fetchYearCalendar(login, selectedYear)
      .then((days) => {
        if (!cancelled) {
          setYearCache((prev) => ({ ...prev, [selectedYear]: days }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setYearCache((prev) => ({ ...prev, [selectedYear]: [] }));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingYear(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, selectedMonth, coveredByDefault, login, githubToken, yearCache]);

  const filteredCommitData = useMemo(() => {
    const sourceDays = coveredByDefault ? commitData : yearCache[selectedYear] || [];
    const dayMap = new Map<string, number>();
    for (const d of sourceDays) {
      dayMap.set(d.date, d.count);
    }

    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      return {
        name: `${dayNum}`,
        date: dateStr,
        commits: dayMap.get(dateStr) ?? 0,
      };
    });
  }, [commitData, yearCache, selectedMonth, selectedYear, coveredByDefault]);

  const monthTotal = useMemo(
    () => filteredCommitData.reduce((sum, d) => sum + d.commits, 0),
    [filteredCommitData]
  );

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prev) => Math.max(prev - 1, years[years.length - 1]));
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prev) => Math.min(prev + 1, currentYear));
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  return (
    <ChartContainer
      title="Commit & Contribution Activity"
      description={`${months[selectedMonth]} ${selectedYear} — ${monthTotal} contribution${monthTotal !== 1 ? "s" : ""}`}
      action={
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handlePrevMonth} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v, 10))}>
            <SelectTrigger className="w-[110px] h-8 text-xs">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {months.map((month, index) => (
                <SelectItem key={month} value={index.toString()}>
                  {month}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v, 10))}>
            <SelectTrigger className="w-[82px] h-8 text-xs">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="ghost" size="icon" onClick={handleNextMonth} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      }
    >
      {isLoading || loadingYear ? (
        <div className="flex h-[300px] items-center justify-center">
          {loadingYear ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : (
            <Skeleton className="h-[250px] w-full" />
          )}
        </div>
      ) : (
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredCommitData} margin={{ top: 8, right: 6, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
              <RechartsTooltip
                cursor={{ fill: "hsl(var(--primary) / 0.08)" }}
                contentStyle={{
                  borderRadius: "10px",
                  background: "hsl(var(--popover))",
                  color: "hsl(var(--popover-foreground))",
                  border: "1px solid hsl(var(--border))",
                  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value} contribution${Number(value) !== 1 ? "s" : ""}`, "Count"]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ""}
              />
              <Bar dataKey="commits" fill="#8b5cf6" radius={[5, 5, 0, 0]} animationDuration={500} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartContainer>
  );
}
