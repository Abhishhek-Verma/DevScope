import { motion } from "framer-motion";
import { Github, GitMerge, BookOpen, Star } from "lucide-react";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { useAuth } from "@/contexts/AuthContext";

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

export function StatsSection() {
  const { isGitHubDataLoading, githubData } = useAuth();

  const stats = githubData?.stats;
  const repositories = githubData?.repositories || [];
  const publicReposList = repositories.filter((r) => !r.private);

  const totalCommits = stats?.totalCommits ?? 0;
  const totalPRs = stats?.totalPRs ?? 0;
  const openSourceCount = stats?.openSourceRepoCount ?? 0;
  const publicRepoCount = stats?.publicRepos ?? publicReposList.length;
  const privateRepoCount = stats?.privateRepos ?? repositories.filter((r) => r.private).length;
  const publicStars = publicReposList.reduce((sum, repo) => sum + (repo.stargazers_count || repo.stars || 0), 0);
  const loading = isGitHubDataLoading && !githubData;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4"
    >
      <motion.div variants={itemVariants}>
        <StatsCard
          title="Commits (Last Year)"
          value={loading ? "..." : totalCommits.toString()}
          icon={Github}
          trend={totalCommits > 0 ? "up" : "neutral"}
          trendValue={
            stats?.restrictedContributions
              ? `Includes ${stats.restrictedContributions} private contrib.`
              : githubData?.source === "graphql"
                ? "Verified via GitHub GraphQL"
                : "Recent public push events"
          }
        />
      </motion.div>
      <motion.div variants={itemVariants}>
        <StatsCard
          title="Pull Requests"
          value={loading ? "..." : totalPRs.toString()}
          icon={GitMerge}
          trend={totalPRs > 0 ? "up" : "neutral"}
          trendValue={
            openSourceCount > 0
              ? `Across ${openSourceCount} external repo${openSourceCount !== 1 ? "s" : ""}`
              : stats?.totalReviews
                ? `${stats.totalReviews} PR reviews (last year)`
                : "Last 12 months"
          }
        />
      </motion.div>
      <motion.div variants={itemVariants}>
        <StatsCard
          title="Repositories"
          value={loading ? "..." : publicRepoCount.toString()}
          icon={BookOpen}
          trend="neutral"
          trendValue={
            privateRepoCount > 0
              ? `Public (+${privateRepoCount} private)`
              : "Public repositories"
          }
        />
      </motion.div>
      <motion.div variants={itemVariants}>
        <StatsCard
          title="Stars Received"
          value={loading ? "..." : publicStars.toString()}
          icon={Star}
          trend={publicStars > 0 ? "up" : "neutral"}
          trendValue="Across public repositories"
        />
      </motion.div>
    </motion.div>
  );
}
