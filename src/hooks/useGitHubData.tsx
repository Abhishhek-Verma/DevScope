import { useAuth } from "@/contexts/AuthContext";
import {
  GitHubContributionDay,
  GitHubLanguage,
  GitHubRepository,
  MonthlyActivityPoint,
  WeeklyActivityPoint,
  OpenSourceContribution,
  GitHubEvent,
} from "@/services/githubApiService";

export type GitHubRepo = GitHubRepository & {
  stars: number;
  contributions: number;
};

export interface GitHubContribution {
  date: string;
  count: number;
  weekday?: number;
}

export type { GitHubLanguage };

export interface GitHubUserData {
  name: string;
  login: string;
  avatar_url: string;
  bio: string;
  followers: number;
  following: number;
  public_repos: number;
  location: string;
  created_at: string;
  company: string;
  blog: string;
  twitter_username: string;
  email: string;
  id: string;
}

export type MonthlyActivity = MonthlyActivityPoint;
export type WeeklyActivity = WeeklyActivityPoint;

interface UseGitHubDataResult {
  userData: GitHubUserData | null;
  repositories: GitHubRepo[];
  openSourceContributions: OpenSourceContribution[];
  languages: GitHubLanguage[];
  contributions: GitHubContributionDay[];
  monthlyActivity: MonthlyActivityPoint[];
  weeklyActivity: WeeklyActivityPoint[];
  topTopics: string[];
  events: GitHubEvent[];
  stats: {
    totalCommits: number;
    totalContributions: number;
    totalPRs: number;
    totalIssues: number;
    totalReviews: number;
    restrictedContributions: number;
    totalStars: number;
    publicRepos: number;
    privateRepos: number;
    openSourceRepoCount: number;
  } | null;
  fetchedAt: string | null;
  source: "graphql" | "rest" | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Shared consumer over AuthContext's single cached GraphQL GitHub payload.
 * Makes ZERO extra API requests when mounted across multiple dashboard/portfolio components.
 */
export function useGitHubData(): UseGitHubDataResult {
  const {
    githubData,
    isGitHubDataLoading,
    isLoading: authLoading,
    githubError,
    refreshGitHubData,
  } = useAuth();

  return {
    userData: (githubData?.userData as unknown as GitHubUserData) || null,
    repositories: (githubData?.repositories as GitHubRepo[]) || [],
    openSourceContributions: githubData?.openSourceContributions || [],
    languages: githubData?.languages || [],
    contributions: githubData?.dailyContributions || [],
    monthlyActivity: githubData?.monthlyActivity || [],
    weeklyActivity: githubData?.weeklyActivity || [],
    topTopics: githubData?.topTopics || [],
    events: githubData?.events || [],
    stats: githubData?.stats || null,
    fetchedAt: githubData?.fetchedAt || null,
    source: githubData?.source || null,
    isLoading: authLoading || isGitHubDataLoading,
    error: githubError,
    refetch: async () => {
      await refreshGitHubData(true);
    },
  };
}
