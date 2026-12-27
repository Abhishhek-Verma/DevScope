import { PageLayout } from "@/components/layout/PageLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RepositoryCard } from "@/components/portfolio/RepositoryCard";
import { motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  Code,
  ExternalLink,
  Github,
  Globe,
  Mail,
  MapPin,
  Share2,
  Star,
  Loader2,
  Briefcase,
  User,
  Award,
  CheckCircle2,
  Zap,
  GitPullRequest,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState, useCallback, useMemo } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useGitHubData } from "@/hooks/useGitHubData";
import {
  GitHubAPIService,
  ComprehensiveGitHubData,
  GitHubRepository,
  getCachedGitHubData,
  setCachedGitHubData,
} from "@/services/githubApiService";

interface ExpertiseBucket {
  key: string;
  title: string;
  skills: string[];
}

function determineExpertiseAreas(
  repos: GitHubRepository[],
  topics: string[]
): ExpertiseBucket[] {
  const buckets: Record<string, Set<string>> = {
    frontend: new Set(),
    backend: new Set(),
    mobile: new Set(),
    ai: new Set(),
    devops: new Set(),
  };

  const hasAny = (text: string, terms: string[]) =>
    terms.some((t) => text.includes(t));

  const addIfMatch = (bucket: Set<string>, text: string, mapping: [string[], string][]) => {
    for (const [keywords, label] of mapping) {
      if (hasAny(text, keywords)) bucket.add(label);
    }
  };

  // Global topic scan first
  const allTextParts: string[] = [...topics];
  for (const repo of repos) {
    const lang = (repo.language || "").toLowerCase();
    const repoText = [
      repo.name || "",
      repo.description || "",
      ...(repo.topics || []),
    ]
      .join(" ")
      .toLowerCase();
    allTextParts.push(repoText);

    // Language-specific signals (without falsely classifying ALL JS/TS as frontend)
    if (lang === "html" || lang === "css" || lang === "scss") {
      buckets.frontend.add("HTML/CSS");
    } else if (lang === "vue") {
      buckets.frontend.add("Vue.js");
    } else if (lang === "svelte") {
      buckets.frontend.add("Svelte");
    } else if (lang === "python") {
      buckets.backend.add("Python");
    } else if (lang === "java") {
      buckets.backend.add("Java");
    } else if (lang === "go") {
      buckets.backend.add("Go");
    } else if (lang === "php") {
      buckets.backend.add("PHP");
    } else if (lang === "ruby") {
      buckets.backend.add("Ruby");
    } else if (lang === "c#") {
      buckets.backend.add("C# / .NET");
    } else if (lang === "rust") {
      buckets.backend.add("Rust");
    } else if (lang === "dart") {
      buckets.mobile.add("Dart / Flutter");
    } else if (lang === "kotlin") {
      buckets.mobile.add("Kotlin / Android");
    } else if (lang === "swift") {
      buckets.mobile.add("Swift / iOS");
    } else if (lang === "jupyter notebook" || lang === "jupyter") {
      buckets.ai.add("Jupyter / Data Science");
    } else if (lang === "shell") {
      buckets.devops.add("Shell Scripting");
    } else if (lang === "hcl") {
      buckets.devops.add("Terraform");
    } else if (lang === "dockerfile") {
      buckets.devops.add("Docker");
    }

    // JS/TS context-aware classification
    if (lang === "typescript" || lang === "javascript") {
      const isBackendJs = hasAny(repoText, [
        "node", "express", "nestjs", "fastify", "backend", "server", "api", "graphql", "prisma", "postgres", "mongo",
      ]);
      const isFrontendJs = hasAny(repoText, [
        "react", "next", "vue", "angular", "svelte", "tailwind", "vite", "frontend", "portfolio", "dashboard", "ui", "web",
      ]);
      const isMobileJs = hasAny(repoText, ["react-native", "expo", "mobile"]);

      if (isFrontendJs || (!isBackendJs && !isMobileJs)) {
        buckets.frontend.add(lang === "typescript" ? "TypeScript" : "JavaScript");
      }
      if (isBackendJs) {
        buckets.backend.add(lang === "typescript" ? "TypeScript (Node)" : "JavaScript (Node)");
      }
      if (isMobileJs) {
        buckets.mobile.add("React Native");
      }
    }
  }

  const fullText = allTextParts.join(" ").toLowerCase();

  addIfMatch(buckets.frontend, fullText, [
    [["react"], "React"],
    [["nextjs", "next.js", "next-"], "Next.js"],
    [["vue"], "Vue.js"],
    [["angular"], "Angular"],
    [["svelte"], "Svelte"],
    [["tailwind"], "Tailwind CSS"],
    [["vite"], "Vite"],
    [["shadcn"], "Shadcn UI"],
    [["framer"], "Framer Motion"],
  ]);

  addIfMatch(buckets.backend, fullText, [
    [["nodejs", "node.js", "node "], "Node.js"],
    [["express"], "Express.js"],
    [["nestjs"], "NestJS"],
    [["django"], "Django"],
    [["flask"], "Flask"],
    [["fastapi"], "FastAPI"],
    [["spring"], "Spring Boot"],
    [["postgres", "postgresql"], "PostgreSQL"],
    [["supabase"], "Supabase"],
    [["firebase"], "Firebase"],
    [["mongodb", "mongo"], "MongoDB"],
    [["mysql"], "MySQL"],
    [["redis"], "Redis"],
    [["graphql"], "GraphQL"],
    [["rest-api", "restful"], "REST APIs"],
  ]);

  addIfMatch(buckets.mobile, fullText, [
    [["flutter"], "Flutter"],
    [["react-native", "react native"], "React Native"],
    [["expo"], "Expo"],
    [["android"], "Android"],
    [["ios", "swiftui"], "iOS / SwiftUI"],
  ]);

  addIfMatch(buckets.ai, fullText, [
    [["machine-learning", "machine learning", " ml "], "Machine Learning"],
    [["deep-learning", "deep learning"], "Deep Learning"],
    [["pytorch"], "PyTorch"],
    [["tensorflow"], "TensorFlow"],
    [["llm", "gemini", "openai", "langchain", "rag"], "LLMs & GenAI"],
    [["nlp"], "NLP"],
    [["data-science", "pandas", "numpy"], "Data Science"],
  ]);

  addIfMatch(buckets.devops, fullText, [
    [["docker"], "Docker"],
    [["kubernetes", "k8s"], "Kubernetes"],
    [["aws"], "AWS"],
    [["azure"], "Azure"],
    [["gcp", "google-cloud"], "Google Cloud"],
    [["vercel", "netlify"], "Cloud Hosting"],
    [["github-actions", "ci-cd", "cicd"], "CI/CD"],
    [["terraform"], "Terraform"],
    [["linux"], "Linux"],
  ]);

  const titles: Record<string, string> = {
    frontend: "Frontend Development",
    backend: "Backend & APIs",
    mobile: "Mobile Development",
    ai: "AI & Data Science",
    devops: "DevOps & Cloud",
  };

  return Object.entries(buckets)
    .filter(([, set]) => set.size > 0)
    .map(([key, set]) => ({
      key,
      title: titles[key],
      skills: Array.from(set).slice(0, 6),
    }));
}

export default function Portfolio() {
  const { username } = useParams<{ username: string }>();
  const { user, githubToken } = useAuth();

  const authUsername =
    user?.user_metadata?.user_name || user?.user_metadata?.preferred_username || "";
  const isViewingOthersProfile = Boolean(
    username && (!user || authUsername.toLowerCase() !== username.toLowerCase())
  );

  const authData = useGitHubData();

  const [publicData, setPublicData] = useState<ComprehensiveGitHubData | null>(null);
  const [isLoadingPublic, setIsLoadingPublic] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);

  const fetchPublicData = useCallback(
    async (force = false) => {
      if (!isViewingOthersProfile || !username) return;

      const cacheKey = `pub_${username.toLowerCase()}`;
      const cached = getCachedGitHubData(cacheKey);
      if (cached) {
        setPublicData(cached.data);
        if (!force && cached.isFresh) {
          setPublicError(null);
          return;
        }
      }

      if (!cached || force) setIsLoadingPublic(true);
      setPublicError(null);

      try {
        const tokenToUse = githubToken || import.meta.env.VITE_GITHUB_PUBLIC_TOKEN;
        const api = new GitHubAPIService(tokenToUse);
        const data = await api.fetchComprehensiveData(username);
        setCachedGitHubData(cacheKey, data);
        setPublicData(data);
      } catch (err: any) {
        if (!cached) {
          if (err?.status === 404) {
            setPublicError(`GitHub user "${username}" not found.`);
          } else if (err?.status === 403) {
            setPublicError("GitHub API rate limit exceeded. Please try again later or log in.");
          } else {
            setPublicError(err?.message || "Failed to load profile data.");
          }
        }
      } finally {
        setIsLoadingPublic(false);
      }
    },
    [username, isViewingOthersProfile, githubToken]
  );

  useEffect(() => {
    fetchPublicData(false);
  }, [fetchPublicData]);

  const displayUserData = isViewingOthersProfile ? publicData?.profile : authData.userData;
  const displayRepos: GitHubRepository[] = useMemo(() => {
    const raw = isViewingOthersProfile ? publicData?.repositories || [] : authData.repositories || [];
    return raw.filter((repo) => !repo.fork && (isViewingOthersProfile ? !repo.private : true));
  }, [isViewingOthersProfile, publicData, authData.repositories]);

  const displayLanguages = isViewingOthersProfile
    ? publicData?.languages || []
    : authData.languages || [];
  const displayTopics = isViewingOthersProfile
    ? publicData?.topTopics || []
    : authData.topTopics || [];
  const displayContributions = isViewingOthersProfile
    ? publicData?.dailyContributions || []
    : authData.contributions || [];
  const displayMonthlyActivity = isViewingOthersProfile
    ? publicData?.monthlyActivity || []
    : authData.monthlyActivity || [];
  const displayOssContributions = isViewingOthersProfile
    ? publicData?.openSourceContributions || []
    : authData.openSourceContributions || [];
  const displayStats = isViewingOthersProfile ? publicData?.stats : authData.stats;

  const isLoading = isViewingOthersProfile
    ? isLoadingPublic && !publicData
    : authData.isLoading && !authData.userData;
  const isRefreshing = isViewingOthersProfile ? isLoadingPublic : authData.isLoading;
  const error = isViewingOthersProfile ? publicError : authData.error;

  const handleRefresh = async () => {
    if (isViewingOthersProfile) {
      await fetchPublicData(true);
    } else {
      await authData.refetch();
    }
    toast.success("Profile data refreshed!");
  };

  const expertiseAreas = useMemo(
    () => determineExpertiseAreas(displayRepos, displayTopics),
    [displayRepos, displayTopics]
  );

  const weekdayActivity = useMemo(() => {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const c of displayContributions) {
      const wd = typeof c.weekday === "number" ? c.weekday : new Date(`${c.date}T00:00:00`).getDay();
      totals[wd] += c.count;
    }
    return names.map((name, i) => ({ name, commits: totals[i] }));
  }, [displayContributions]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } },
  };

  const totalStars = displayRepos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
  const totalContributionsCount =
    displayStats?.totalContributions ??
    displayContributions.reduce((total, item) => total + item.count, 0);

  return (
    <PageLayout>
      <div className="container py-8">
        {isLoading ? (
          <div className="flex min-h-[70vh] flex-col items-center justify-center">
            <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
            <h2 className="text-xl font-semibold">Loading GitHub profile...</h2>
            <p className="text-muted-foreground">Fetching profile data and contributions.</p>
          </div>
        ) : error ? (
          <Alert variant="destructive" className="max-w-2xl mx-auto">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error loading profile</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <>
            {/* Profile Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8 relative overflow-hidden rounded-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-devscope-600/20 to-devscope-400/10 backdrop-blur-sm z-0" />
              <div className="relative z-10 p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
                <Avatar className="h-28 w-28 border-4 border-white dark:border-gray-800 shadow-xl">
                  <AvatarImage src={displayUserData?.avatar_url} alt={username || "User"} />
                  <AvatarFallback>{username?.substring(0, 2).toUpperCase() || "GH"}</AvatarFallback>
                </Avatar>
                <div className="flex-grow">
                  <h1 className="text-3xl font-bold">{displayUserData?.name || username}</h1>
                  <p className="text-xl text-muted-foreground mb-2">
                    {displayUserData?.bio || "GitHub Developer"}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <Badge variant="outline" className="gap-1 border-devscope-200 px-2 py-1">
                      <Github className="h-3 w-3" />
                      <span>{displayUserData?.login || username}</span>
                    </Badge>
                    {displayUserData?.location && (
                      <Badge variant="outline" className="gap-1 border-devscope-200 px-2 py-1">
                        <MapPin className="h-3 w-3" />
                        <span>{displayUserData.location}</span>
                      </Badge>
                    )}
                    {displayUserData?.email && (
                      <Badge variant="outline" className="gap-1 border-devscope-200 px-2 py-1">
                        <Mail className="h-3 w-3" />
                        <span>{displayUserData.email}</span>
                      </Badge>
                    )}
                    {displayUserData?.blog && (
                      <Badge variant="outline" className="gap-1 border-devscope-200 px-2 py-1">
                        <Globe className="h-3 w-3" />
                        <span>{displayUserData.blog}</span>
                      </Badge>
                    )}
                    <Badge variant="outline" className="gap-1 border-devscope-200 px-2 py-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        Joined{" "}
                        {new Date(displayUserData?.created_at || Date.now()).toLocaleDateString(
                          "en-US",
                          { month: "long", year: "numeric" }
                        )}
                      </span>
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="flex items-center gap-2 bg-white/90 dark:bg-gray-800/90 rounded-lg px-3 py-2 shadow-sm">
                      <BookOpen className="h-4 w-4 text-devscope-600" />
                      <div>
                        <div className="font-semibold">{displayUserData?.public_repos || 0}</div>
                        <div className="text-xs text-muted-foreground">Repositories</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white/90 dark:bg-gray-800/90 rounded-lg px-3 py-2 shadow-sm">
                      <User className="h-4 w-4 text-devscope-600" />
                      <div>
                        <div className="font-semibold">{displayUserData?.followers || 0}</div>
                        <div className="text-xs text-muted-foreground">Followers</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white/90 dark:bg-gray-800/90 rounded-lg px-3 py-2 shadow-sm">
                      <Star className="h-4 w-4 text-devscope-600" />
                      <div>
                        <div className="font-semibold">{totalStars}</div>
                        <div className="text-xs text-muted-foreground">Stars</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white/90 dark:bg-gray-800/90 rounded-lg px-3 py-2 shadow-sm">
                      <GitHubActivity className="h-4 w-4 text-devscope-600" />
                      <div>
                        <div className="font-semibold">{totalContributionsCount}</div>
                        <div className="text-xs text-muted-foreground">Contributions (1y)</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
                  <Button
                    size="sm"
                    className="gap-1"
                    onClick={() =>
                      window.open(`https://github.com/${displayUserData?.login || username}`, "_blank")
                    }
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>Follow on GitHub</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      toast.success("Profile URL copied to clipboard!");
                    }}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Profile</span>
                  </Button>
                </div>
              </div>
            </motion.div>

            {/* Tabs Section (All 3 tabs accessible publicly!) */}
            <Tabs defaultValue="projects" className="mb-8">
              <TabsList className="mb-6 grid w-full grid-cols-3">
                <TabsTrigger value="projects">Projects</TabsTrigger>
                <TabsTrigger value="skills">Skills & Technologies</TabsTrigger>
                <TabsTrigger value="contributions">GitHub Contributions</TabsTrigger>
              </TabsList>

              {/* Projects Tab */}
              <TabsContent value="projects" className="space-y-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-bold">GitHub Repositories</h2>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                    <span>{isRefreshing ? "Refreshing..." : "Refresh Data"}</span>
                  </Button>
                </div>

                {displayRepos.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayRepos.map((repo, index) => (
                      <RepositoryCard
                        key={repo.id || repo.name}
                        repo={{ ...repo, stars: repo.stargazers_count, contributions: repo.contributions || 0 } as any}
                        index={index}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                      <BookOpen className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-medium mb-2">No repositories found</h3>
                    <p className="text-muted-foreground mb-4">
                      This GitHub account doesn't have any non-forked repositories to display.
                    </p>
                  </div>
                )}
              </TabsContent>

              {/* Skills Tab */}
              <TabsContent value="skills" className="space-y-6">
                <motion.div initial="hidden" animate="visible" variants={containerVariants}>
                  <motion.div variants={itemVariants} className="mb-6 flex items-center gap-2">
                    <Code className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-bold">Skills & Technologies</h2>
                  </motion.div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <motion.div variants={itemVariants}>
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <Award className="h-5 w-5 text-primary" />
                            <CardTitle className="text-xl">Identified Skills</CardTitle>
                          </div>
                          <CardDescription>Based on repository languages and topics</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {displayLanguages.map((lang) => (
                              <Badge
                                key={lang.name}
                                variant="secondary"
                                className="bg-primary/10 text-primary hover:bg-primary/20 py-1 px-3 flex items-center gap-1.5"
                              >
                                <div
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: lang.color }}
                                />
                                {lang.name}
                              </Badge>
                            ))}

                            {displayTopics.map((topic) => (
                              <Badge
                                key={topic}
                                variant="secondary"
                                className="bg-primary/10 text-primary hover:bg-primary/20 py-1 px-3"
                              >
                                {topic}
                              </Badge>
                            ))}

                            {displayLanguages.length === 0 && displayTopics.length === 0 && (
                              <p className="text-sm text-muted-foreground">
                                No languages or topics detected yet.
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div variants={itemVariants}>
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <Code className="h-5 w-5 text-primary" />
                            <CardTitle className="text-xl">Languages</CardTitle>
                          </div>
                          <CardDescription>
                            {displayLanguages.some((l) => (l.bytes || 0) > 0)
                              ? "Code volume distribution"
                              : "Programming language distribution"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={displayLanguages}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={90}
                                  paddingAngle={2}
                                  dataKey="value"
                                >
                                  {displayLanguages.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                                </Pie>
                                <Tooltip
                                  formatter={(value, name) => [`${value}%`, name]}
                                  contentStyle={{
                                    borderRadius: "8px",
                                    background: "rgba(255, 255, 255, 0.95)",
                                    color: "#111827",
                                    boxShadow: "0 4px 10px rgba(0, 0, 0, 0.1)",
                                  }}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="mt-4 flex flex-wrap justify-center gap-2">
                            {displayLanguages.map((lang) => (
                              <div key={lang.name} className="flex items-center gap-1">
                                <div
                                  className="h-3 w-3 rounded-full"
                                  style={{ backgroundColor: lang.color }}
                                />
                                <span className="text-xs">
                                  {lang.name} ({lang.value}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div variants={itemVariants} className="md:col-span-2">
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-primary" />
                            <CardTitle className="text-xl">Areas of Expertise</CardTitle>
                          </div>
                          <CardDescription>
                            Context-aware analysis of languages, frameworks, topics, and descriptions
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                            {expertiseAreas.length > 0 ? (
                              expertiseAreas.map((area) => (
                                <div key={area.key} className="bg-primary/5 p-4 rounded-lg">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Zap className="h-5 w-5 text-primary" />
                                    <h3 className="font-semibold">{area.title}</h3>
                                  </div>
                                  <ul className="space-y-2 text-sm">
                                    {area.skills.map((skill) => (
                                      <li key={skill} className="flex items-center gap-2">
                                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                                        <span>{skill}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))
                            ) : (
                              <div className="md:col-span-3 text-center py-8">
                                <p className="text-muted-foreground">
                                  Not enough repository data to determine areas of expertise yet.
                                </p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </div>
                </motion.div>
              </TabsContent>

              {/* Contributions Tab (now visible to public visitors too!) */}
              <TabsContent value="contributions" className="space-y-6">
                <motion.div initial="hidden" animate="visible" variants={containerVariants}>
                  <motion.div variants={itemVariants} className="mb-6 flex items-center gap-2">
                    <GitHubActivity className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-bold">GitHub Contributions</h2>
                  </motion.div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <motion.div variants={itemVariants}>
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xl">Activity by Weekday</CardTitle>
                          <CardDescription>Total contributions per day of the week (last 12 months)</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={weekdayActivity}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Bar dataKey="commits" name="Contributions" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div variants={itemVariants}>
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xl">Monthly Activity</CardTitle>
                          <CardDescription>Rolling 12-month contribution trend</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={displayMonthlyActivity}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="label" />
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Line type="monotone" dataKey="commits" name="Contributions" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} />
                                <Line type="monotone" dataKey="prs" name="PRs" stroke="#06b6d4" strokeWidth={2} dot={{ r: 3 }} />
                                <Line type="monotone" dataKey="issues" name="Issues" stroke="#f97316" strokeWidth={2} dot={{ r: 3 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </div>

                  {/* Open Source Contributions Section */}
                  {displayOssContributions.length > 0 && (
                    <motion.div variants={itemVariants} className="mt-6">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-xl">
                            <GitPullRequest className="h-5 w-5 text-primary" />
                            <span>Open-Source Contributions</span>
                          </CardTitle>
                          <CardDescription>
                            External repositories contributed to over the last 12 months
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mt-2">
                            {displayOssContributions.slice(0, 9).map((oss) => (
                              <div
                                key={oss.fullName}
                                className="rounded-lg border p-4 hover:shadow-md transition-all"
                              >
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="font-semibold text-sm truncate">{oss.fullName}</span>
                                  {oss.stars > 0 && (
                                    <Badge variant="outline" className="gap-1 shrink-0">
                                      <Star className="h-3 w-3" />
                                      <span>{oss.stars}</span>
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
                                  {oss.commits > 0 && <span>{oss.commits} commits</span>}
                                  {oss.prs > 0 && <span>{oss.prs} PRs</span>}
                                  {oss.issues > 0 && <span>{oss.issues} issues</span>}
                                </div>
                                <a
                                  href={oss.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>View Repository</span>
                                </a>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}

                  <motion.div variants={itemVariants} className="mt-6">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xl">Top Repositories</CardTitle>
                        <CardDescription>Most popular and active projects</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mt-4">
                          {displayRepos.length > 0 ? (
                            [...displayRepos]
                              .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
                              .slice(0, 6)
                              .map((repo) => (
                                <motion.div
                                  key={repo.id || repo.name}
                                  whileHover={{ y: -5 }}
                                  className="rounded-lg border p-4 hover:shadow-md transition-all"
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h3 className="font-semibold truncate">{repo.name}</h3>
                                    <Badge variant="outline" className="gap-1">
                                      <Star className="h-3 w-3" />
                                      <span>{repo.stargazers_count}</span>
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                                    {repo.description || "No description available"}
                                  </p>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1">
                                      <div
                                        className="h-2 w-2 rounded-full"
                                        style={{
                                          backgroundColor:
                                            displayLanguages.find((l) => l.name === repo.language)?.color ||
                                            "#6e7781",
                                        }}
                                      />
                                      <span className="text-xs">{repo.language || "Unknown"}</span>
                                    </div>
                                    <a
                                      href={repo.html_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      <span>View</span>
                                    </a>
                                  </div>
                                </motion.div>
                              ))
                          ) : (
                            <div className="col-span-full text-center py-8">
                              <p className="text-muted-foreground">No repositories found</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </motion.div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </PageLayout>
  );
}

function GitHubActivity(props: any) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="2" y="7" width="3" height="10" rx="1" />
      <rect x="8" y="5" width="3" height="14" rx="1" />
      <rect x="14" y="3" width="3" height="18" rx="1" />
      <rect x="20" y="6" width="3" height="12" rx="1" />
    </svg>
  );
}
