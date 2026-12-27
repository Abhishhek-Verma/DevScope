import React, { createContext, useState, useEffect, useContext, useCallback, useRef, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabaseDataService } from "@/services/supabaseDataService";
import {
  GitHubAPIService,
  ComprehensiveGitHubData,
  GitHubRepository,
  GitHubUserProfile,
  GitHubContributionDay,
  GitHubLanguage,
  MonthlyActivityPoint,
  WeeklyActivityPoint,
  OpenSourceContribution,
  GitHubEvent,
  getCachedGitHubData,
  setCachedGitHubData,
  clearCachedGitHubData,
} from "@/services/githubApiService";

interface AuthProviderProps {
  children: ReactNode;
}

export interface GitHubUser extends Omit<GitHubUserProfile, "id"> {
  id: string;
}

export interface GitHubContributionLegacy {
  month: string;
  commits: number;
  prs?: number;
  issues?: number;
}

export interface GitHubData {
  userData: GitHubUser;
  repositories: GitHubRepository[];
  openSourceContributions: OpenSourceContribution[];
  contributions: GitHubContributionLegacy[];
  dailyContributions: GitHubContributionDay[];
  monthlyActivity: MonthlyActivityPoint[];
  weeklyActivity: WeeklyActivityPoint[];
  languages: GitHubLanguage[];
  topTopics: string[];
  events: GitHubEvent[];
  stats: ComprehensiveGitHubData["stats"];
  fetchedAt: string;
  source: "graphql" | "rest";
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  loginWithGitHub: () => Promise<void>;
  logout: () => Promise<void>;
  githubData: GitHubData | null;
  isGitHubDataLoading: boolean;
  githubError: string | null;
  refreshGitHubData: (force?: boolean) => Promise<void>;
  githubToken: string | null;
}

function toGitHubData(comprehensive: ComprehensiveGitHubData, userId: string): GitHubData {
  return {
    userData: {
      ...comprehensive.profile,
      id: userId,
    },
    repositories: comprehensive.repositories.map((repo) => ({
      ...repo,
      stars: repo.stargazers_count,
      contributions: repo.contributions || 0,
    })),
    openSourceContributions: comprehensive.openSourceContributions,
    contributions: comprehensive.monthlyActivity.map((m) => ({
      month: m.name,
      commits: m.commits,
      prs: m.prs,
      issues: m.issues,
    })),
    dailyContributions: comprehensive.dailyContributions,
    monthlyActivity: comprehensive.monthlyActivity,
    weeklyActivity: comprehensive.weeklyActivity,
    languages: comprehensive.languages,
    topTopics: comprehensive.topTopics,
    events: comprehensive.events,
    stats: comprehensive.stats,
    fetchedAt: comprehensive.fetchedAt,
    source: comprehensive.source,
  };
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const TOKEN_SESSION_KEY = "devscope_gh_token";

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [githubData, setGithubData] = useState<GitHubData | null>(null);
  const [isGitHubDataLoading, setIsGitHubDataLoading] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubToken, setGithubToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(TOKEN_SESSION_KEY);
    } catch {
      return null;
    }
  });
  const inFlightRef = useRef<Promise<void> | null>(null);
  const navigate = useNavigate();

  const applyToken = useCallback((token: string | null | undefined) => {
    if (token) {
      setGithubToken(token);
      try {
        sessionStorage.setItem(TOKEN_SESSION_KEY, token);
      } catch {
        // Ignore
      }
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user?.id) {
        const cached = getCachedGitHubData(`self_${session.user.id}`);
        if (cached) {
          setGithubData(toGitHubData(cached.data, session.user.id));
        }
      }
      applyToken(session?.provider_token);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.provider_token) {
        applyToken(session.provider_token);
      } else if (event === "SIGNED_OUT") {
        setGithubToken(null);
        try {
          sessionStorage.removeItem(TOKEN_SESSION_KEY);
        } catch {
          // Ignore
        }
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [applyToken]);

  const fetchGitHubData = useCallback(
    async (force = false) => {
      if (!user || !githubToken) return;

      const cacheKey = `self_${user.id}`;
      const cached = getCachedGitHubData(cacheKey);

      // Hydrate immediately from browser cache for instant load
      if (cached) {
        setGithubData(toGitHubData(cached.data, user.id));
        if (!force && cached.isFresh) {
          setGithubError(null);
          return;
        }
      }

      // Deduplicate concurrent calls
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const promise = (async () => {
        if (!cached || force) {
          setIsGitHubDataLoading(true);
        }
        setGithubError(null);

        try {
          const githubApi = new GitHubAPIService(githubToken);
          const comprehensiveData = await githubApi.fetchComprehensiveData();

          setCachedGitHubData(cacheKey, comprehensiveData);
          setGithubData(toGitHubData(comprehensiveData, user.id));

          // Persist snapshot in Supabase asynchronously (never blocks UI)
          supabaseDataService
            .storeComprehensiveData(comprehensiveData, user.id)
            .catch(() => {});
        } catch (error) {
          const msg = error instanceof Error ? error.message : "Failed to fetch GitHub data";
          setGithubError(msg);
          if (!cached) {
            toast.error("Failed to fetch GitHub data");
          }
        } finally {
          setIsGitHubDataLoading(false);
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = promise;
      return promise;
    },
    [user, githubToken]
  );

  useEffect(() => {
    if (user && githubToken) {
      fetchGitHubData(false);
    }
  }, [user, githubToken, fetchGitHubData]);

  const refreshGitHubData = useCallback(
    async (force = true) => {
      await fetchGitHubData(force);
    },
    [fetchGitHubData]
  );

  const loginWithGitHub = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          scopes: "read:user user:email repo",
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        toast.error(`Login error: ${error.message}`);
      }
    } catch {
      toast.error("An unexpected error occurred during login");
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(`Logout error: ${error.message}`);
      } else {
        clearCachedGitHubData();
        try {
          sessionStorage.removeItem(TOKEN_SESSION_KEY);
        } catch {
          // Ignore
        }
        setGithubData(null);
        setGithubToken(null);
        setGithubError(null);
        navigate("/login");
        toast.success("Successfully logged out");
      }
    } catch {
      toast.error("An unexpected error occurred during logout");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isLoading,
        loginWithGitHub,
        logout,
        githubData,
        isGitHubDataLoading,
        githubError,
        refreshGitHubData,
        githubToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
