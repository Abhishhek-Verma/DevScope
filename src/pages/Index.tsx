import { Button } from "@/components/ui/button";
import { Link, Navigate } from "react-router-dom";
import {
  Code2,
  Github,
  Briefcase,
  Laptop,
  BarChart,
  User,
  ArrowRight,
  GitPullRequest,
  Sparkles,
  Flame,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { y: 18, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 120, damping: 18 },
  },
};

const TECH_STACK = [
  { name: "React", tag: "UI" },
  { name: "TypeScript", tag: "TS" },
  { name: "Tailwind CSS", tag: "CSS" },
  { name: "Supabase", tag: "DB" },
  { name: "GitHub GraphQL", tag: "API" },
  { name: "Recharts", tag: "VIZ" },
  { name: "Framer Motion", tag: "FX" },
  { name: "Shadcn UI", tag: "KIT" },
];

const Index = () => {
  const { user, isLoading } = useAuth();

  if (user && !isLoading) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background antialiased">
      {/* Header */}
      <header className="border-b border-border/60 bg-background/85 backdrop-blur-md sticky top-0 z-40">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/25">
              <Code2 className="h-4.5 w-4.5 text-primary" />
            </div>
            <span className="font-heading text-lg font-bold tracking-tight">DevScope</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login">
              <Button size="sm" className="gap-1.5 font-medium">
                <Github className="h-4 w-4" />
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden py-20 md:py-28">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.16),_transparent_55%)]" />
          <div className="container flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mb-6"
            >
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full border-primary/30 bg-primary/5 px-3.5 py-1 font-mono text-xs font-medium text-primary"
              >
                <Sparkles className="h-3 w-3" />
                Powered by GitHub GraphQL
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.4 }}
              className="font-heading mb-5 max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-5xl md:text-6xl lg:text-[4.25rem]"
            >
              Visualize Your{" "}
              <span className="bg-gradient-to-r from-devscope-600 via-primary to-cyan-500 bg-clip-text text-transparent">
                Developer Journey
              </span>
            </motion.h1>

            <motion.p
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.16, duration: 0.4 }}
              className="mb-9 max-w-[38rem] text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Track real GitHub commits, open-source pull requests, and coding streaks — and turn
              them into a shareable developer portfolio in seconds.
            </motion.p>

            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.24, duration: 0.4 }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <Link to="/login">
                <Button
                  size="lg"
                  className="w-full gap-2 px-7 font-medium shadow-sm sm:w-auto bg-gradient-to-r from-devscope-600 to-devscope-500 hover:from-devscope-700 hover:to-devscope-600"
                >
                  <Github className="h-4.5 w-4.5" />
                  <span>Continue with GitHub</span>
                </Button>
              </Link>
              <a href="#features">
                <Button size="lg" variant="outline" className="w-full gap-2 px-6 font-medium sm:w-auto">
                  <span>Explore Features</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
            </motion.div>

            {/* Quick metrics strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34 }}
              className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-muted-foreground"
            >
              <span className="inline-flex items-center gap-1.5 font-mono">
                <GitPullRequest className="h-3.5 w-3.5 text-primary" />
                Real Open-Source PRs
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                Live Streaks &amp; Rhythm
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <BarChart className="h-3.5 w-3.5 text-cyan-500" />
                Instant Local Cache
              </span>
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="border-y border-border/60 bg-muted/30 py-20" id="features">
          <div className="container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={containerVariants}
              className="flex flex-col items-center gap-12 md:flex-row"
            >
              <div className="md:w-1/2">
                <motion.div variants={itemVariants} className="mb-3">
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
                    About DevScope
                  </span>
                </motion.div>
                <motion.h2
                  variants={itemVariants}
                  className="font-heading mb-5 text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-4xl"
                >
                  A developer portfolio built from real work.
                </motion.h2>
                <motion.p
                  variants={itemVariants}
                  className="mb-4 text-base leading-relaxed text-muted-foreground"
                >
                  No fake estimates or stale spreadsheets. DevScope connects directly to GitHub
                  GraphQL to surface your real daily contributions, private work, language volume,
                  and open-source pull requests.
                </motion.p>
                <motion.p
                  variants={itemVariants}
                  className="mb-7 text-base leading-relaxed text-muted-foreground"
                >
                  Share a clean public link with recruiters, teammates, or clients — always fast
                  and up to date.
                </motion.p>
                <motion.div variants={itemVariants}>
                  <Link to="/login">
                    <Button className="gap-2 font-medium">
                      <User className="h-4 w-4" />
                      Create Your Portfolio
                    </Button>
                  </Link>
                </motion.div>
              </div>

              <motion.div
                variants={itemVariants}
                className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:w-1/2"
              >
                {[
                  {
                    icon: Github,
                    title: "GitHub GraphQL",
                    desc: "Real commits, PRs, issues, and external OSS repos in one query.",
                  },
                  {
                    icon: BarChart,
                    title: "Analytics Dashboard",
                    desc: "Daily activity calendar, 12-week trends, streaks, and peak hours.",
                  },
                  {
                    icon: Briefcase,
                    title: "Public Portfolio",
                    desc: "Shareable profile showcasing projects, skills, and expertise.",
                  },
                  {
                    icon: Laptop,
                    title: "AI Summaries",
                    desc: "Concise developer bios tailored from your actual repositories.",
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="rounded-xl border border-border/60 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/15">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="font-heading mb-1 text-base font-semibold tracking-tight">
                      {title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Tech Stack Section */}
        <section className="py-20" id="technologies">
          <div className="container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={containerVariants}
              className="mb-12 text-center"
            >
              <motion.div variants={itemVariants} className="mb-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
                  Tech Stack
                </span>
              </motion.div>
              <motion.h2
                variants={itemVariants}
                className="font-heading mb-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl"
              >
                Built with modern tooling
              </motion.h2>
              <motion.p
                variants={itemVariants}
                className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                Fast client caching, type-safe APIs, and accessible UI primitives designed for
                clarity.
              </motion.p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={containerVariants}
              className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            >
              {TECH_STACK.map((tech) => (
                <motion.div
                  key={tech.name}
                  variants={itemVariants}
                  className="group rounded-xl border border-border/60 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <div className="mb-3 inline-flex rounded-md bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-primary">
                    {tech.tag}
                  </div>
                  <h3 className="font-heading text-sm font-semibold tracking-tight">{tech.name}</h3>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t border-border/60 bg-gradient-to-b from-muted/40 to-background py-20">
          <div className="container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={containerVariants}
              className="mx-auto max-w-2xl text-center"
            >
              <motion.h2
                variants={itemVariants}
                className="font-heading mb-4 text-3xl font-bold tracking-[-0.02em] sm:text-4xl"
              >
                Ready to share your coding story?
              </motion.h2>
              <motion.p
                variants={itemVariants}
                className="mb-8 text-base leading-relaxed text-muted-foreground"
              >
                Connect your GitHub account to launch your live analytics dashboard and public
                developer portfolio.
              </motion.p>
              <motion.div
                variants={itemVariants}
                className="flex flex-col justify-center gap-3 sm:flex-row"
              >
                <Link to="/login">
                  <Button
                    size="lg"
                    className="w-full gap-2 px-7 font-medium sm:w-auto bg-gradient-to-r from-devscope-600 to-devscope-500 hover:from-devscope-700 hover:to-devscope-600"
                  >
                    <Github className="h-4.5 w-4.5" />
                    <span>Get Started Free</span>
                  </Button>
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-8">
        <div className="container flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-primary" />
            <span className="font-mono text-xs text-muted-foreground">
              © 2026 DevScope. Built for developers.
            </span>
          </div>
          <div className="flex gap-6 text-xs text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#technologies" className="hover:text-foreground transition-colors">
              Tech Stack
            </a>
            <Link to="/login" className="hover:text-foreground transition-colors">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
