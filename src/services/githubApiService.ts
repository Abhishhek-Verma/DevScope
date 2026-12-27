/**
 * Unified GitHub API Service (GraphQL-first with REST fallback + localStorage SWR cache)
 * Eliminates serial PR waterfalls, duplicate fetches, and fake/estimated metrics.
 */

export interface GitHubUserProfile {
  login: string;
  id: number;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  email: string | null;
  blog: string | null;
  company: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
  hireable: boolean | null;
  gravatar_id: string | null;
  html_url: string;
  type: string;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name?: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  topics: string[];
  html_url: string;
  homepage: string | null;
  private: boolean;
  fork: boolean;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  size: number;
  default_branch: string;
  license: { key: string; name: string; spdx_id: string } | null;
  has_issues: boolean;
  has_projects: boolean;
  has_wiki: boolean;
  archived: boolean;
  disabled: boolean;
  visibility: string;
  owner: {
    login: string;
    id: number;
  };
  stars?: number;
  contributions?: number;
  languageBytes?: Record<string, number>;
}

export interface GitHubContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  weekday: number; // 0 = Sun .. 6 = Sat
}

export interface GitHubLanguage {
  name: string;
  value: number; // percentage 0..100
  color: string;
  bytes?: number;
}

export interface MonthlyActivityPoint {
  key: string; // YYYY-MM
  name: string; // Jan, Feb...
  label: string; // Jan '26
  year: number;
  month: number; // 0..11
  commits: number;
  prs: number;
  issues: number;
}

export interface WeeklyActivityPoint {
  name: string; // e.g. "Dec 14"
  weekStart: string; // YYYY-MM-DD
  commits: number;
  prs: number;
  issues: number;
  total: number;
}

export interface OpenSourceContribution {
  fullName: string;
  name: string;
  owner: string;
  url: string;
  stars: number;
  language: string | null;
  commits: number;
  prs: number;
  issues: number;
  isExternal: boolean;
}

export interface GitHubEvent {
  id: string;
  type: string;
  actor: {
    id: number;
    login: string;
    avatar_url: string;
  };
  repo: {
    id: number;
    name: string;
    url: string;
  };
  payload: any;
  public: boolean;
  created_at: string;
}

export interface GitHubOrganization {
  login: string;
  id: number;
  avatar_url: string;
  description: string | null;
  url: string;
}

export interface ComprehensiveGitHubData {
  profile: GitHubUserProfile;
  repositories: GitHubRepository[];
  openSourceContributions: OpenSourceContribution[];
  events: GitHubEvent[];
  organizations: GitHubOrganization[];
  dailyContributions: GitHubContributionDay[];
  monthlyActivity: MonthlyActivityPoint[];
  weeklyActivity: WeeklyActivityPoint[];
  languages: GitHubLanguage[];
  topTopics: string[];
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
  };
  fetchedAt: string;
  source: "graphql" | "rest";
}

export const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: "#f7df1e",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  Java: "#b07219",
  "C#": "#178600",
  Go: "#00ADD8",
  Ruby: "#701516",
  PHP: "#4F5D95",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Dart: "#00B4AB",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Rust: "#DEA584",
  C: "#555555",
  "C++": "#f34b7d",
  Shell: "#89e051",
  Vue: "#41B883",
  Svelte: "#ff3e00",
  "Jupyter Notebook": "#DA5B0B",
  Jupyter: "#DA5B0B",
  Dockerfile: "#384d54",
  HCL: "#844FBA",
  Other: "#6e7781",
};

const CACHE_PREFIX = "devscope_gh_v2_";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes fresh
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const VIEWER_CONTRIBUTION_QUERY = `
  query($from: DateTime!, $to: DateTime!) {
    viewer {
      databaseId
      login
      name
      avatarUrl
      bio
      location
      email
      websiteUrl
      company
      twitterUsername
      createdAt
      updatedAt
      url
      isHireable
      followers { totalCount }
      following { totalCount }
      publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: [OWNER]) { totalCount }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 40) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            isFork
            isPrivate
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) { totalCount }
        }
        pullRequestContributionsByRepository(maxRepositories: 25) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) { totalCount }
        }
        issueContributionsByRepository(maxRepositories: 25) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) { totalCount }
        }
      }
      pullRequests(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes { createdAt state repository { nameWithOwner } }
      }
      issues(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes { createdAt state repository { nameWithOwner } }
      }
      repositories(first: 60, ownerAffiliations: [OWNER], orderBy: { field: PUSHED_AT, direction: DESC }) {
        totalCount
        nodes {
          databaseId
          name
          nameWithOwner
          description
          url
          homepageUrl
          stargazerCount
          forkCount
          isFork
          isPrivate
          isArchived
          isDisabled
          diskUsage
          createdAt
          updatedAt
          pushedAt
          defaultBranchRef { name }
          licenseInfo { key name spdxId }
          primaryLanguage { name color }
          languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
          repositoryTopics(first: 12) {
            nodes { topic { name } }
          }
          issues(states: OPEN) { totalCount }
          watchers { totalCount }
          owner { login }
        }
      }
    }
  }
`;

export function getCachedGitHubData(key: string): { data: ComprehensiveGitHubData; isFresh: boolean } | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ComprehensiveGitHubData;
    if (!parsed?.fetchedAt || !parsed?.profile) return null;
    const age = Date.now() - new Date(parsed.fetchedAt).getTime();
    return { data: parsed, isFresh: age < CACHE_TTL_MS };
  } catch {
    return null;
  }
}

export function setCachedGitHubData(key: string, data: ComprehensiveGitHubData): void {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key.toLowerCase()}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function clearCachedGitHubData(key?: string): void {
  try {
    if (key) {
      localStorage.removeItem(`${CACHE_PREFIX}${key.toLowerCase()}`);
      return;
    }
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(CACHE_PREFIX)) toRemove.push(k);
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

const YEAR_CONTRIBUTION_QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            isFork
            isPrivate
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) {
            totalCount
          }
        }
        pullRequestContributionsByRepository(maxRepositories: 50) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) {
            totalCount
          }
        }
        issueContributionsByRepository(maxRepositories: 50) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            owner { login }
            primaryLanguage { name color }
          }
          contributions(first: 1) {
            totalCount
          }
        }
      }
      pullRequests(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          createdAt
          state
          repository { nameWithOwner }
        }
      }
      issues(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          createdAt
          state
          repository { nameWithOwner }
        }
      }
      repositories(first: 100, ownerAffiliations: [OWNER], orderBy: { field: PUSHED_AT, direction: DESC }) {
        totalCount
        nodes {
          databaseId
          name
          nameWithOwner
          description
          url
          homepageUrl
          stargazerCount
          forkCount
          isFork
          isPrivate
          isArchived
          isDisabled
          diskUsage
          createdAt
          updatedAt
          pushedAt
          defaultBranchRef { name }
          licenseInfo { key name spdxId }
          primaryLanguage { name color }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name color }
            }
          }
          repositoryTopics(first: 20) {
            nodes {
              topic { name }
            }
          }
          issues(states: OPEN) { totalCount }
          watchers { totalCount }
          owner { login }
        }
      }
    }
  }
`;

const YEAR_CALENDAR_ONLY_QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
  }
`;

function buildRollingMonths(
  dailyContributions: GitHubContributionDay[],
  prDates: string[],
  issueDates: string[]
): MonthlyActivityPoint[] {
  const now = new Date();
  const buckets: MonthlyActivityPoint[] = [];
  const indexByKey = new Map<string, number>();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    indexByKey.set(key, buckets.length);
    buckets.push({
      key,
      name: MONTH_NAMES[month],
      label: `${MONTH_NAMES[month]} '${String(year).slice(-2)}`,
      year,
      month,
      commits: 0,
      prs: 0,
      issues: 0,
    });
  }

  for (const day of dailyContributions) {
    const key = day.date.slice(0, 7);
    const idx = indexByKey.get(key);
    if (idx !== undefined) buckets[idx].commits += day.count;
  }

  for (const iso of prDates) {
    const key = iso.slice(0, 7);
    const idx = indexByKey.get(key);
    if (idx !== undefined) buckets[idx].prs += 1;
  }

  for (const iso of issueDates) {
    const key = iso.slice(0, 7);
    const idx = indexByKey.get(key);
    if (idx !== undefined) buckets[idx].issues += 1;
  }

  return buckets;
}

function buildWeeklyActivity(
  dailyContributions: GitHubContributionDay[],
  prDates: string[],
  issueDates: string[],
  numWeeks = 12
): WeeklyActivityPoint[] {
  const sorted = [...dailyContributions].sort((a, b) => a.date.localeCompare(b.date));
  const now = new Date();
  const startOfThisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());

  const weeks: WeeklyActivityPoint[] = [];
  const weekRanges: { start: string; end: string }[] = [];

  for (let i = numWeeks - 1; i >= 0; i--) {
    const ws = new Date(startOfThisWeek);
    ws.setDate(startOfThisWeek.getDate() - i * 7);
    const we = new Date(ws);
    we.setDate(ws.getDate() + 6);
    const start = ws.toISOString().slice(0, 10);
    const end = we.toISOString().slice(0, 10);
    weekRanges.push({ start, end });
    weeks.push({
      name: `${MONTH_NAMES[ws.getMonth()]} ${ws.getDate()}`,
      weekStart: start,
      commits: 0,
      prs: 0,
      issues: 0,
      total: 0,
    });
  }

  const findWeekIndex = (dateStr: string) => {
    const d = dateStr.slice(0, 10);
    return weekRanges.findIndex((r) => d >= r.start && d <= r.end);
  };

  for (const day of sorted) {
    const idx = findWeekIndex(day.date);
    if (idx !== -1) weeks[idx].commits += day.count;
  }
  for (const iso of prDates) {
    const idx = findWeekIndex(iso);
    if (idx !== -1) weeks[idx].prs += 1;
  }
  for (const iso of issueDates) {
    const idx = findWeekIndex(iso);
    if (idx !== -1) weeks[idx].issues += 1;
  }
  for (const w of weeks) {
    w.total = w.commits + w.prs + w.issues;
  }

  return weeks;
}

function calculateLanguages(repositories: GitHubRepository[]): GitHubLanguage[] {
  const byteMap: Record<string, number> = {};
  let hasBytes = false;

  for (const repo of repositories) {
    if (repo.fork) continue;
    if (repo.languageBytes && Object.keys(repo.languageBytes).length > 0) {
      hasBytes = true;
      for (const [lang, size] of Object.entries(repo.languageBytes)) {
        byteMap[lang] = (byteMap[lang] || 0) + size;
      }
    }
  }

  if (hasBytes) {
    const totalBytes = Object.values(byteMap).reduce((sum, v) => sum + v, 0);
    if (totalBytes > 0) {
      return Object.entries(byteMap)
        .map(([name, bytes]) => ({
          name,
          bytes,
          value: Math.max(1, Math.round((bytes / totalBytes) * 100)),
          color: LANGUAGE_COLORS[name] || LANGUAGE_COLORS.Other,
        }))
        .sort((a, b) => (b.bytes || 0) - (a.bytes || 0))
        .slice(0, 10);
    }
  }

  // Fallback: count by primary language
  const countMap: Record<string, number> = {};
  for (const repo of repositories) {
    if (repo.fork) continue;
    if (repo.language) {
      countMap[repo.language] = (countMap[repo.language] || 0) + 1;
    }
  }
  const total = Object.values(countMap).reduce((sum, c) => sum + c, 0);
  if (total === 0) return [];

  return Object.entries(countMap)
    .map(([name, count]) => ({
      name,
      value: Math.round((count / total) * 100),
      color: LANGUAGE_COLORS[name] || LANGUAGE_COLORS.Other,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

function calculateTopTopics(repositories: GitHubRepository[]): string[] {
  const counter: Record<string, number> = {};
  for (const repo of repositories) {
    for (const topic of repo.topics || []) {
      const normalized = topic.trim().toLowerCase();
      if (normalized) counter[normalized] = (counter[normalized] || 0) + 1;
    }
  }
  return Object.entries(counter)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([topic]) => topic);
}

export class GitHubAPIService {
  private baseUrl = "https://api.github.com";
  private token?: string;

  constructor(token?: string | null) {
    this.token = token || undefined;
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      Accept: "application/vnd.github.v3+json",
    };
    if (this.token) {
      headers["Authorization"] = `token ${this.token}`;
    }
    return headers;
  }

  private async fetchJSON(url: string): Promise<any> {
    const response = await fetch(url, { headers: this.getHeaders() });
    if (!response.ok) {
      const err: any = new Error(`GitHub API error: ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return response.json();
  }

  private async fetchGraphQL(query: string, variables: Record<string, any>): Promise<any> {
    if (!this.token) {
      throw new Error("No token for GraphQL");
    }
    const response = await fetch(`${this.baseUrl}/graphql`, {
      method: "POST",
      headers: {
        Authorization: `bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) {
      throw new Error(`GitHub GraphQL error: ${response.status}`);
    }
    const json = await response.json();
    if (json.errors?.length) {
      throw new Error(json.errors[0].message || "GraphQL query failed");
    }
    return json.data;
  }

  async fetchYearCalendar(login: string, year: number): Promise<GitHubContributionDay[]> {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;

    const cacheKey = `cal_${login}_${year}`;
    const cached = localStorage.getItem(`${CACHE_PREFIX}${cacheKey.toLowerCase()}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as { days: GitHubContributionDay[]; ts: number };
        const isCurrentYear = year === new Date().getFullYear();
        const maxAge = isCurrentYear ? CACHE_TTL_MS : 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - parsed.ts < maxAge) return parsed.days;
      } catch {
        // Refetch
      }
    }

    const data = await this.fetchGraphQL(YEAR_CALENDAR_ONLY_QUERY, { login, from, to });
    const weeks = data?.user?.contributionsCollection?.contributionCalendar?.weeks || [];
    const days: GitHubContributionDay[] = weeks.flatMap((w: any) =>
      (w.contributionDays || []).map((d: any) => ({
        date: d.date,
        count: d.contributionCount,
        weekday: d.weekday,
      }))
    );
    try {
      localStorage.setItem(
        `${CACHE_PREFIX}${cacheKey.toLowerCase()}`,
        JSON.stringify({ days, ts: Date.now() })
      );
    } catch {
      // Ignore quota
    }
    return days;
  }

  async fetchUserProfile(username?: string): Promise<GitHubUserProfile> {
    if (username) {
      return this.fetchJSON(`${this.baseUrl}/users/${encodeURIComponent(username)}`);
    }
    return this.fetchJSON(`${this.baseUrl}/user`);
  }

  async fetchEvents(login: string): Promise<GitHubEvent[]> {
    try {
      return await this.fetchJSON(`${this.baseUrl}/users/${encodeURIComponent(login)}/events?per_page=100`);
    } catch {
      return [];
    }
  }

  async fetchOrganizations(): Promise<GitHubOrganization[]> {
    if (!this.token) return [];
    try {
      return await this.fetchJSON(`${this.baseUrl}/user/orgs`);
    } catch {
      return [];
    }
  }

  /**
   * Primary comprehensive fetch: 1 GraphQL call + profile + events (parallel, ~0.8-1.5s total).
   * Falls back cleanly to REST if no token or GraphQL fails.
   */
  async fetchComprehensiveData(targetUsername?: string): Promise<ComprehensiveGitHubData> {
    const to = new Date();
    const from = new Date(to);
    from.setFullYear(to.getFullYear() - 1);

    // Fast path for logged-in user: single GraphQL viewer call (no prior REST /user roundtrip!)
    if (!targetUsername && this.token) {
      try {
        const gqlData = await this.fetchGraphQL(VIEWER_CONTRIBUTION_QUERY, {
          from: from.toISOString(),
          to: to.toISOString(),
        });
        const v = gqlData?.viewer;
        if (v?.login) {
          const profile: GitHubUserProfile = {
            login: v.login,
            id: v.databaseId || 0,
            avatar_url: v.avatarUrl,
            name: v.name || null,
            bio: v.bio || null,
            location: v.location || null,
            email: v.email || null,
            blog: v.websiteUrl || null,
            company: v.company || null,
            twitter_username: v.twitterUsername || null,
            public_repos: v.publicRepos?.totalCount ?? 0,
            public_gists: 0,
            followers: v.followers?.totalCount ?? 0,
            following: v.following?.totalCount ?? 0,
            created_at: v.createdAt,
            updated_at: v.updatedAt,
            hireable: v.isHireable ?? null,
            gravatar_id: null,
            html_url: v.url,
            type: "User",
          };
          const [events, organizations] = await Promise.all([
            this.fetchEvents(v.login),
            this.fetchOrganizations(),
          ]);
          return this.buildFromGraphQL(profile, v, events, organizations);
        }
      } catch (err) {
        console.warn("[GitHubAPIService] viewer GraphQL failed, falling back:", err);
      }
    }

    const profile = await this.fetchUserProfile(targetUsername);
    const login = profile.login;

    // Fetch GraphQL, events, and orgs in parallel
    const [graphqlResult, eventsResult, orgsResult] = await Promise.allSettled([
      this.fetchGraphQL(YEAR_CONTRIBUTION_QUERY, {
        login,
        from: from.toISOString(),
        to: to.toISOString(),
      }),
      this.fetchEvents(login),
      targetUsername ? Promise.resolve([]) : this.fetchOrganizations(),
    ]);

    const events = eventsResult.status === "fulfilled" ? eventsResult.value : [];
    const organizations = orgsResult.status === "fulfilled" ? orgsResult.value : [];

    if (graphqlResult.status === "fulfilled" && graphqlResult.value?.user) {
      return this.buildFromGraphQL(profile, graphqlResult.value.user, events, organizations);
    }

    // Fallback: REST-only (e.g. unauthenticated public profile)
    return this.buildFromREST(profile, events, organizations);
  }

  private buildFromGraphQL(
    profile: GitHubUserProfile,
    gqlUser: any,
    events: GitHubEvent[],
    organizations: GitHubOrganization[]
  ): ComprehensiveGitHubData {
    const loginLower = profile.login.toLowerCase();
    const cc = gqlUser.contributionsCollection || {};
    const weeks = cc.contributionCalendar?.weeks || [];

    const dailyContributions: GitHubContributionDay[] = weeks.flatMap((w: any) =>
      (w.contributionDays || []).map((d: any) => ({
        date: d.date,
        count: d.contributionCount,
        weekday: d.weekday,
      }))
    );

    // Build per-repo contribution map (includes EXTERNAL open-source repos!)
    const ossMap = new Map<string, OpenSourceContribution>();
    const repoCommitCountMap = new Map<string, number>();

    const upsertOss = (entry: any, field: "commits" | "prs" | "issues") => {
      const repo = entry?.repository;
      if (!repo?.nameWithOwner) return;
      const count = entry?.contributions?.totalCount || 0;
      const key = repo.nameWithOwner.toLowerCase();
      if (field === "commits") {
        repoCommitCountMap.set(key, (repoCommitCountMap.get(key) || 0) + count);
      }
      const isExternal = repo.owner?.login?.toLowerCase() !== loginLower;
      const existing = ossMap.get(key) || {
        fullName: repo.nameWithOwner,
        name: repo.name,
        owner: repo.owner?.login || "",
        url: repo.url,
        stars: repo.stargazerCount || 0,
        language: repo.primaryLanguage?.name || null,
        commits: 0,
        prs: 0,
        issues: 0,
        isExternal,
      };
      existing[field] += count;
      ossMap.set(key, existing);
    };

    (cc.commitContributionsByRepository || []).forEach((e: any) => upsertOss(e, "commits"));
    (cc.pullRequestContributionsByRepository || []).forEach((e: any) => upsertOss(e, "prs"));
    (cc.issueContributionsByRepository || []).forEach((e: any) => upsertOss(e, "issues"));

    const openSourceContributions = Array.from(ossMap.values())
      .filter((r) => r.isExternal)
      .sort((a, b) => b.commits + b.prs * 3 + b.issues - (a.commits + a.prs * 3 + a.issues));

    // Normalize owned repositories with byte-level languages & real commit counts
    const repositories: GitHubRepository[] = (gqlUser.repositories?.nodes || []).map((r: any) => {
      const languageBytes: Record<string, number> = {};
      for (const edge of r.languages?.edges || []) {
        if (edge?.node?.name && edge?.size) {
          languageBytes[edge.node.name] = edge.size;
        }
      }
      const topics = (r.repositoryTopics?.nodes || [])
        .map((n: any) => n?.topic?.name)
        .filter(Boolean);
      const key = (r.nameWithOwner || `${profile.login}/${r.name}`).toLowerCase();
      const contributions = repoCommitCountMap.get(key) || 0;

      return {
        id: r.databaseId || 0,
        name: r.name,
        full_name: r.nameWithOwner,
        description: r.description || null,
        language: r.primaryLanguage?.name || null,
        stargazers_count: r.stargazerCount || 0,
        forks_count: r.forkCount || 0,
        watchers_count: r.watchers?.totalCount || 0,
        open_issues_count: r.issues?.totalCount || 0,
        topics,
        html_url: r.url,
        homepage: r.homepageUrl || null,
        private: !!r.isPrivate,
        fork: !!r.isFork,
        created_at: r.createdAt,
        updated_at: r.updatedAt,
        pushed_at: r.pushedAt || r.updatedAt,
        size: r.diskUsage || 0,
        default_branch: r.defaultBranchRef?.name || "main",
        license: r.licenseInfo
          ? { key: r.licenseInfo.key, name: r.licenseInfo.name, spdx_id: r.licenseInfo.spdxId }
          : null,
        has_issues: true,
        has_projects: false,
        has_wiki: false,
        archived: !!r.isArchived,
        disabled: !!r.isDisabled,
        visibility: r.isPrivate ? "private" : "public",
        owner: { login: r.owner?.login || profile.login, id: 0 },
        stars: r.stargazerCount || 0,
        contributions,
        languageBytes,
      };
    });

    const prDates: string[] = (gqlUser.pullRequests?.nodes || []).map((n: any) => n.createdAt);
    const issueDates: string[] = (gqlUser.issues?.nodes || []).map((n: any) => n.createdAt);

    const monthlyActivity = buildRollingMonths(dailyContributions, prDates, issueDates);
    const weeklyActivity = buildWeeklyActivity(dailyContributions, prDates, issueDates, 12);
    const languages = calculateLanguages(repositories);
    const topTopics = calculateTopTopics(repositories);

    const totalStars = repositories.reduce((sum, r) => sum + r.stargazers_count, 0);
    const privateRepos = repositories.filter((r) => r.private).length;
    const publicRepos = profile.public_repos ?? repositories.filter((r) => !r.private).length;

    return {
      profile,
      repositories,
      openSourceContributions,
      events,
      organizations,
      dailyContributions,
      monthlyActivity,
      weeklyActivity,
      languages,
      topTopics,
      stats: {
        totalCommits: cc.totalCommitContributions || 0,
        totalContributions: cc.contributionCalendar?.totalContributions || 0,
        totalPRs: cc.totalPullRequestContributions || 0,
        totalIssues: cc.totalIssueContributions || 0,
        totalReviews: cc.totalPullRequestReviewContributions || 0,
        restrictedContributions: cc.restrictedContributionsCount || 0,
        totalStars,
        publicRepos,
        privateRepos,
        openSourceRepoCount: openSourceContributions.length,
      },
      fetchedAt: new Date().toISOString(),
      source: "graphql",
    };
  }

  private async buildFromREST(
    profile: GitHubUserProfile,
    events: GitHubEvent[],
    organizations: GitHubOrganization[]
  ): Promise<ComprehensiveGitHubData> {
    const loginLower = profile.login.toLowerCase();
    const reposUrl = this.token
      ? `${this.baseUrl}/user/repos?per_page=100&sort=pushed`
      : `${this.baseUrl}/users/${encodeURIComponent(profile.login)}/repos?per_page=100&sort=pushed`;

    let rawRepos: any[] = [];
    try {
      rawRepos = await this.fetchJSON(reposUrl);
    } catch {
      rawRepos = [];
    }

    const repositories: GitHubRepository[] = (Array.isArray(rawRepos) ? rawRepos : []).map((r: any) => ({
      ...r,
      stars: r.stargazers_count || 0,
      contributions: 0,
    }));

    // Build approximate daily counts from recent public events (no fake random data!)
    const dayMap = new Map<string, number>();
    const prDates: string[] = [];
    const issueDates: string[] = [];
    const ossMap = new Map<string, OpenSourceContribution>();

    for (const ev of events) {
      const dateStr = ev.created_at.slice(0, 10);
      const repoFull = ev.repo?.name || "";
      const [owner = "", name = repoFull] = repoFull.split("/");
      const isExternal = owner.toLowerCase() !== loginLower && !!owner;

      if (ev.type === "PushEvent") {
        const count = ev.payload?.size || ev.payload?.commits?.length || 1;
        dayMap.set(dateStr, (dayMap.get(dateStr) || 0) + count);
        if (isExternal) {
          const existing = ossMap.get(repoFull.toLowerCase()) || {
            fullName: repoFull,
            name,
            owner,
            url: `https://github.com/${repoFull}`,
            stars: 0,
            language: null,
            commits: 0,
            prs: 0,
            issues: 0,
            isExternal: true,
          };
          existing.commits += count;
          ossMap.set(repoFull.toLowerCase(), existing);
        }
      } else if (ev.type === "PullRequestEvent" && ev.payload?.action === "opened") {
        prDates.push(ev.created_at);
      } else if (ev.type === "IssuesEvent" && ev.payload?.action === "opened") {
        issueDates.push(ev.created_at);
      }
    }

    const dailyContributions: GitHubContributionDay[] = [];
    const now = new Date();
    for (let i = 364; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const date = d.toISOString().slice(0, 10);
      dailyContributions.push({
        date,
        count: dayMap.get(date) || 0,
        weekday: d.getDay(),
      });
    }

    const openSourceContributions = Array.from(ossMap.values());
    const monthlyActivity = buildRollingMonths(dailyContributions, prDates, issueDates);
    const weeklyActivity = buildWeeklyActivity(dailyContributions, prDates, issueDates, 12);
    const languages = calculateLanguages(repositories);
    const topTopics = calculateTopTopics(repositories);
    const totalStars = repositories.reduce((sum, r) => sum + r.stargazers_count, 0);
    const totalCommits = dailyContributions.reduce((sum, d) => sum + d.count, 0);

    return {
      profile,
      repositories,
      openSourceContributions,
      events,
      organizations,
      dailyContributions,
      monthlyActivity,
      weeklyActivity,
      languages,
      topTopics,
      stats: {
        totalCommits,
        totalContributions: totalCommits + prDates.length + issueDates.length,
        totalPRs: prDates.length,
        totalIssues: issueDates.length,
        totalReviews: 0,
        restrictedContributions: 0,
        totalStars,
        publicRepos: profile.public_repos || repositories.filter((r) => !r.private).length,
        privateRepos: repositories.filter((r) => r.private).length,
        openSourceRepoCount: openSourceContributions.length,
      },
      fetchedAt: new Date().toISOString(),
      source: "rest",
    };
  }
}
