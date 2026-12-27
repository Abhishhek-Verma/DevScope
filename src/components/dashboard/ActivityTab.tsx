import { motion } from "framer-motion";
import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useGitHubData } from "@/hooks/useGitHubData";
import { ActivityOverviewChart } from "./ActivityOverviewChart";
import { CodingTimeChart, ActivityInsights } from "./CodingTimeChart";
import { RecentActivityCard } from "./RecentActivityCard";
import { RepoTable } from "@/components/dashboard/RepoTable";
import { Skeleton } from "@/components/ui/skeleton";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ActivityTab() {
  const { isLoading, isGitHubDataLoading, githubData } = useAuth();
  const { weeklyActivity, contributions, repositories, events, userData } = useGitHubData();

  const loading = (isLoading || isGitHubDataLoading) && !githubData;

  // Real average contributions per weekday + streaks & peak day/hour
  const { weekdayData, insights } = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    for (const day of contributions) {
      const wd = typeof day.weekday === "number" ? day.weekday : new Date(`${day.date}T00:00:00`).getDay();
      totals[wd] += day.count;
      counts[wd] += 1;
    }

    const data = WEEKDAY_NAMES.map((name, idx) => ({
      name,
      hours: counts[idx] > 0 ? parseFloat((totals[idx] / counts[idx]).toFixed(2)) : 0,
      total: totals[idx],
    }));

    // Streaks from chronologically sorted days
    const sorted = [...contributions].sort((a, b) => a.date.localeCompare(b.date));
    let longestStreak = 0;
    let running = 0;
    for (const day of sorted) {
      if (day.count > 0) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else {
        running = 0;
      }
    }

    let currentStreak = 0;
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].count > 0) {
        currentStreak += 1;
      } else if (i === sorted.length - 1) {
        // Allow today having 0 commits without breaking yesterday's streak
        continue;
      } else {
        break;
      }
    }

    const maxIdx = totals.indexOf(Math.max(...totals));
    const mostActiveDay = totals[maxIdx] > 0 ? WEEKDAY_NAMES[maxIdx] : "N/A";

    // Peak local hour from recent GitHub event timestamps
    const hourCounts = new Array(24).fill(0);
    for (const ev of events) {
      const h = new Date(ev.created_at).getHours();
      hourCounts[h] += 1;
    }
    const maxHourCount = Math.max(...hourCounts);
    let peakHour: string | null = null;
    if (maxHourCount > 0) {
      const h = hourCounts.indexOf(maxHourCount);
      const suffix = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      peakHour = `${h12} ${suffix}`;
    }

    const computedInsights: ActivityInsights = {
      currentStreak,
      longestStreak,
      mostActiveDay,
      peakHour,
    };

    return { weekdayData: data, insights: computedInsights };
  }, [contributions, events]);

  // Real last 12 calendar weeks
  const activityData = useMemo(
    () =>
      weeklyActivity.map((w) => ({
        name: w.name,
        commits: w.commits,
        prs: w.prs,
        issues: w.issues,
      })),
    [weeklyActivity]
  );

  // Sort repos by real contributions, then stars
  const sortedRepos = useMemo(
    () =>
      [...repositories].sort(
        (a, b) => (b.contributions || 0) - (a.contributions || 0) || (b.stars || 0) - (a.stars || 0)
      ),
    [repositories]
  );

  return (
    <div className="space-y-6">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <motion.div variants={itemVariants}>
          <ActivityOverviewChart activityData={activityData} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <CodingTimeChart timeData={weekdayData} insights={insights} />
        </motion.div>
      </motion.div>

      <motion.div variants={itemVariants}>
        <RecentActivityCard isLoading={loading} />
      </motion.div>

      <motion.div variants={itemVariants}>
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-[400px] w-full" />
          </div>
        ) : (
          <RepoTable repositories={sortedRepos} username={userData?.login} />
        )}
      </motion.div>
    </div>
  );
}
