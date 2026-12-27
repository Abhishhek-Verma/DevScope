import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { Heart, BookMarked, FileText, CheckCircle2, Trophy, Star, GitMerge, LucideIcon } from "lucide-react";
import { GoalsCard, Goal } from "./GoalsCard";
import { AchievementsCard, Achievement } from "./AchievementsCard";
import { useAuth } from "@/contexts/AuthContext";
import { useGitHubData } from "@/hooks/useGitHubData";
import { getUserGoals, saveUserGoals, type UserGoal } from "@/integrations/supabase/database";
import { toast } from "sonner";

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

const ICON_MAP: Record<string, LucideIcon> = {
  Heart,
  BookMarked,
  Star,
  CheckCircle2,
  Trophy,
  GitMerge,
  FileText,
};

const getDefaultGoals = (): Goal[] => [
  { name: "Commit Contributions", current: 0, target: 500, icon: Heart },
  { name: "Public Repositories", current: 0, target: 20, icon: BookMarked },
  { name: "GitHub Stars", current: 0, target: 100, icon: Star },
  { name: "Code Reviews", current: 0, target: 50, icon: CheckCircle2 },
];

export function GoalsTab() {
  const { user } = useAuth();
  const { repositories, contributions, stats } = useGitHubData();

  const totalCommits = stats?.totalCommits ?? contributions.reduce((sum, item) => sum + item.count, 0);
  const totalRepos = stats?.publicRepos ?? repositories.filter((r) => !r.private).length;
  const totalStars = repositories
    .filter((r) => !r.private)
    .reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
  const totalReviews = stats?.totalReviews ?? 0;

  const [goalsData, setGoalsData] = useState<Goal[]>(getDefaultGoals());
  const [goalsLoaded, setGoalsLoaded] = useState(false);
  const lastSavedKeyRef = useRef<string>("");

  // 1. Load saved goals from database first
  useEffect(() => {
    let cancelled = false;
    async function loadGoals() {
      if (!user?.id) {
        setGoalsLoaded(true);
        return;
      }

      try {
        const dbGoals = await getUserGoals(user.id);
        if (!cancelled && dbGoals.length > 0) {
          setGoalsData(
            dbGoals.map((g) => ({
              name: g.goal_name,
              current: g.current_value || 0,
              target: g.target_value,
              icon: ICON_MAP[g.icon_name || "Heart"] || Heart,
            }))
          );
        }
      } catch {
        if (!cancelled) toast.error("Failed to load goals");
      } finally {
        if (!cancelled) setGoalsLoaded(true);
      }
    }

    loadGoals();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const saveGoals = async (goals: Goal[]) => {
    if (!user?.id) return;
    try {
      const dbGoals: UserGoal[] = goals.map((g) => {
        const iconName = Object.keys(ICON_MAP).find((key) => ICON_MAP[key] === g.icon) || "Heart";
        return {
          user_id: user.id,
          goal_name: g.name,
          target_value: g.target,
          current_value: g.current,
          icon_name: iconName,
          is_completed: g.current >= g.target,
        };
      });
      await saveUserGoals(user.id, dbGoals);
    } catch {
      toast.error("Failed to save goals");
    }
  };

  const handleAddGoal = async (name: string, target: number) => {
    const newGoal: Goal = { name, current: 0, target, icon: Trophy };
    const updatedGoals = [...goalsData, newGoal];
    setGoalsData(updatedGoals);
    await saveGoals(updatedGoals);
  };

  // 2. Only sync metrics AFTER goals are loaded AND GitHub stats exist
  useEffect(() => {
    if (!goalsLoaded || !stats) return;

    const metricsKey = `${totalCommits}|${totalRepos}|${totalStars}|${totalReviews}`;
    if (lastSavedKeyRef.current === metricsKey) return;

    setGoalsData((prev) => {
      let changed = false;
      const updated = prev.map((goal) => {
        let nextCurrent = goal.current;
        if (goal.name === "Commit Contributions") nextCurrent = totalCommits;
        else if (goal.name === "Public Repositories") nextCurrent = totalRepos;
        else if (goal.name === "GitHub Stars") nextCurrent = totalStars;
        else if (goal.name === "Code Reviews") nextCurrent = totalReviews;

        if (nextCurrent !== goal.current) {
          changed = true;
          return { ...goal, current: nextCurrent };
        }
        return goal;
      });

      if (changed) {
        lastSavedKeyRef.current = metricsKey;
        saveGoals(updated);
      } else {
        lastSavedKeyRef.current = metricsKey;
      }
      return updated;
    });
  }, [goalsLoaded, stats, totalCommits, totalRepos, totalStars, totalReviews]);

  const calculateAchievements = (): Achievement[] => {
    const achievements: Achievement[] = [];

    const recent30 = [...contributions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 30);
    const daysWithCommits = recent30.filter((day) => day.count > 0).length;
    if (daysWithCommits >= 15) {
      achievements.push({
        title: "Consistent Contributor",
        description: `Active for ${daysWithCommits} of the last 30 days`,
        icon: Trophy,
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      });
    }

    const popularRepos = repositories.filter((repo) => (repo.stargazers_count || 0) >= 10);
    if (popularRepos.length > 0) {
      const mostStarred = popularRepos.reduce((max, repo) =>
        repo.stargazers_count > max.stargazers_count ? repo : max
      );
      achievements.push({
        title: "Popular Repository",
        description: `${mostStarred.name} reached ${mostStarred.stargazers_count} stars`,
        icon: Star,
        date: new Date(mostStarred.updated_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      });
    }

    if (totalCommits >= 100) {
      achievements.push({
        title: "Commit Century",
        description: `Reached ${totalCommits} commits in the last year`,
        icon: GitMerge,
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      });
    }

    if ((stats?.openSourceRepoCount || 0) > 0) {
      achievements.push({
        title: "Open-Source Contributor",
        description: `Contributed to ${stats?.openSourceRepoCount} external repositor${stats?.openSourceRepoCount === 1 ? "y" : "ies"}`,
        icon: CheckCircle2,
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      });
    }

    if (achievements.length === 0) {
      achievements.push({
        title: "Getting Started",
        description: "Keep contributing to unlock achievements!",
        icon: Trophy,
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      });
    }

    return achievements;
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="grid grid-cols-1 gap-6 lg:grid-cols-3"
    >
      <motion.div variants={itemVariants} className="lg:col-span-2">
        <GoalsCard goals={goalsData} onAddGoal={handleAddGoal} />
      </motion.div>

      <motion.div variants={itemVariants}>
        <AchievementsCard achievements={calculateAchievements()} />
      </motion.div>
    </motion.div>
  );
}
