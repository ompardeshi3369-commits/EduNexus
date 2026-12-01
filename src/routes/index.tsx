import { useEffect } from "react";
import { LandingBackground } from "@/components/landing-background";
import { CampusHeroCap } from "@/components/campus-hero-details";
import { DockNav } from "@/components/dock-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarRange,
  Cloud,
  GraduationCap,
  Landmark,
  Sparkles,
  Users,
} from "lucide-react";
import campusHero from "@/assets/campus-hero.jpg";
import campusLife from "@/assets/campus-life.jpg";
import logo from "@/assets/edunexus-logo.png";
import { AnimatedCounter } from "@/components/animated-counter";
import { RotatingHeadline } from "@/components/rotating-headline";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/hooks/use-reveal";
import { ScrollFillText } from "@/components/scroll-fill-text";
import { RecruiterBelt } from "@/components/recruiter-belt";
import { LandingShowcase } from "@/components/landing-showcase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduNexus — Learn Today, Build Tomorrow" },
      {
        name: "description",
        content:
          "EduNexus is a smart campus platform that brings students, faculty and administrators together — timetable, attendance, assignments, study materials, exams and more in one place.",
      },
      { property: "og:title", content: "EduNexus — Learn Today, Build Tomorrow" },
      {
        property: "og:description",
        content:
          "One cloud platform for classes, attendance, assignments, materials, tests and campus life.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const NAV_LINKS = [
  { label: "Home", href: "#top" },
  { label: "Modules", href: "#modules" },
  { label: "Notices", href: "#notices" },
  { label: "Campus Life", href: "#campus-life" },
  { label: "About", href: "#about" },
];

const HERO_STATS = [
  { icon: Sparkles, value: "25+", label: "Academic Modules" },
  { icon: Users, value: "3", label: "User Roles (Student · Faculty · Admin)" },
  { icon: Cloud, value: "100%", label: "Cloud Based Platform" },
  { icon: Landmark, value: "One Campus", label: "Many Opportunities" },
];


const NOTICES = [
  { tag: "IMPORTANT", title: "Internal Assessment Schedule Released", date: "20 Nov 2026" },
  { tag: "ACADEMIC", title: "Database Assignment Submission Deadline", date: "18 Nov 2026" },
  { tag: "EVENT", title: "Annual Cultural Fest 2026", date: "15 Nov 2026" },
  { tag: "GENERAL", title: "Library Timings Updated", date: "12 Nov 2026" },
];

const EVENTS = [
  { day: "25", mon: "NOV", title: "Workshop on Cloud Computing", sub: "Seminar Hall, 10:00 AM" },
  { day: "28", mon: "NOV", title: "Alumni Interaction Session", sub: "Main Auditorium, 02:00 PM" },
  { day: "05", mon: "DEC", title: "End Semester Exam Form Submission", sub: "Last date to submit the form" },
];

const FOOTER_STATS = [
  { icon: GraduationCap, value: "7,000+", label: "Students in Zeal Society" },
  { icon: Users, value: "1996", label: "Established" },
  { icon: ArrowUpRight, value: "15.11 LPA", label: "Highest Package" },
  { icon: Sparkles, value: "NAAC A+", label: "Accredited" },
];

const NOTICE_TAG_STYLES: Record<string, string> = {
  IMPORTANT: "bg-destructive/15 text-destructive border-destructive/30",
  ACADEMIC: "bg-primary/15 text-primary border-primary/30",
  EVENT: "bg-lavender/15 text-lavender border-lavender/30",
  GENERAL: "bg-chart-2/15 text-chart-2 border-chart-2/30",
};


function Index() {
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (searchParams.get("type") === "recovery" || hashParams.get("type") === "recovery") {
      window.location.replace(`/reset-password${window.location.search}${window.location.hash}`);
      return;
    }
    if (
      searchParams.has("code") ||
      searchParams.has("error") ||
      hashParams.has("access_token") ||
      hashParams.has("error")
    ) {
      window.location.replace(`/auth${window.location.search}${window.location.hash}`);
    }
  }, []);

  return (
    <div id="top" className="homepage-warm relative min-h-screen overflow-x-clip bg-background text-foreground">
      <LandingBackground />

      {/* Top utility bar */}
      <div className="relative z-20 hidden border-b border-border/60 bg-background/60 backdrop-blur-md md:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <GraduationCap className="h-3.5 w-3.5 text-primary" />
            EduNexus — MCA Academic Management &amp; Learning Platform
          </span>
          <span className="flex items-center gap-5">
            <span>Help &amp; Support</span>
          </span>
        </div>
      </div>

      {/* Navigation */}
      <header className="public-glass-nav sticky top-3 z-30 mx-3 mt-4 rounded-full md:mx-6">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 md:px-5">
          <a href="#top" className="flex min-w-0 shrink-0 items-center gap-2.5 lg:border-r lg:border-border lg:pr-5">
            <img src={logo} alt="EduNexus logo" className="h-9 w-9 shrink-0 rounded-xl" width={36} height={36} />
            <span className="leading-tight">
              <span className="block font-display text-xl font-semibold tracking-tight">EduNexus</span>
              <span className="hidden text-[9px] font-medium tracking-[0.25em] text-muted-foreground sm:block">
                LEARN · GROW · CONNECT
              </span>
            </span>
          </a>
          <DockNav links={NAV_LINKS} />
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" className="hidden rounded-full sm:inline-flex"><Link
              to="/auth"
              className="nav-pop-button glow-trace-button hidden rounded-full border border-border bg-glass px-4 py-2 text-sm font-semibold transition hover:border-primary/50 hover:text-primary sm:inline-flex"
            >
              Sign in
            </Link></Button>
            <Button asChild className="rounded-full"><Link
              to="/auth"
              className="nav-pop-button group inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-6px_var(--ring)] transition hover:brightness-110"
            >
              Student Portal
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link></Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-[1400px] px-4 pt-10 md:px-6 md:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="homepage-hero-copy relative">
            <CampusHeroCap />
            <p className="text-xs font-semibold tracking-[0.3em] text-lavender">
              A SMARTER CAMPUS · A BRIGHTER TOMORROW
            </p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
              <span className="hero-headline-reveal">Learn</span>{" "}
              <span className="hero-headline-reveal hero-headline-word-2">Today</span>
              <br />
              <span className="homepage-headline-accent"><RotatingHeadline /><svg className="homepage-headline-underline" viewBox="0 0 350 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10Q172 0 347 10Q172 5 3 10Z" fill="currentColor" /></svg></span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              EduNexus brings students, faculty and administrators together on a single
              cloud-based platform to learn, explore and achieve more — classes, attendance,
              assignments, materials, exams and campus life in one nexus.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg" className="animate-shimmer h-auto rounded-full"><Link
                to="/auth"
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_40px_-8px_var(--ring)] transition hover:brightness-110"
              >
                <span><span className="hero-headline-reveal hero-action-word-1">Explore</span>{" "}<span className="hero-headline-reveal hero-action-word-2">EduNexus</span></span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link></Button>
              <Button asChild variant="outline" size="lg" className="h-auto rounded-full"><Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-glass px-6 py-3 text-sm font-semibold transition hover:border-primary/50 hover:text-primary"
              >
                <Bell className="h-4 w-4" />
                <span><span className="hero-headline-reveal hero-action-word-3">View</span>{" "}<span className="hero-headline-reveal hero-action-word-4">Notices</span></span>
              </Link></Button>
            </div>
          </div>

          <div className="campus-photo-composition relative">
            <div className="hero-panel campus-photo-frame aspect-[16/10]">
              <img
                src={campusHero}
                alt="Modern campus academic block and courtyard at golden-hour dusk"
                className="h-full w-full object-cover"
                width={1600}
                height={1000}
              />
            </div>
            {/* Floating quote card */}
            <div className="glass-strong campus-photo-quote absolute right-0 bottom-4 w-44 rounded-2xl p-4 sm:w-60 sm:p-5 md:bottom-8">
              <span className="campus-photo-quote-mark font-display text-4xl leading-none">“</span>
              <p className="mt-1 font-display text-lg font-semibold leading-snug">
                Education Empowers a Better You
              </p>
              <p className="mt-3 text-[10px] font-semibold tracking-[0.3em] text-muted-foreground">
                — EDUNEXUS
              </p>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="glass mt-12 grid grid-cols-2 gap-6 rounded-3xl px-6 py-5 md:flex md:items-center md:justify-between md:gap-4 lg:px-10">
          <div className="col-span-2 mb-2 flex items-center gap-3 text-xs text-muted-foreground md:col-span-1 md:mb-0 md:max-w-32">
            <ArrowDown className="h-5 w-5 animate-bounce text-primary" />
            <span>Scroll to explore</span>
          </div>
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <span className="icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <stat.icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-xl font-semibold leading-tight"><AnimatedCounter value={stat.value} /></span>
                <span className="block text-[11px] leading-tight text-muted-foreground">{stat.label}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <ScrollFillText text="Zeal College of Engineering & Research" sub="Pune · NAAC A+ accredited · Learning, growing and building tomorrow — together on EduNexus." />

      <LandingShowcase />

      {/* Notices · Events · Campus life */}
      <Reveal><section id="notices" className="relative z-10 mx-auto max-w-[1400px] scroll-mt-24 px-4 pb-16 md:px-6">
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Latest notices */}
          <div className="glass rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Bell className="h-5 w-5 text-primary" />
                Latest Notices
              </h3>
              <a href="#notices" className="text-xs text-muted-foreground transition-colors hover:text-primary">
                View All →
              </a>
            </div>
            <ul className="space-y-4">
              {NOTICES.map((notice) => (
                <li key={notice.title} className="flex items-center gap-3">
                  <span
                    className={`shrink-0 rounded-md border px-2 py-1 text-[9px] font-bold tracking-wider ${NOTICE_TAG_STYLES[notice.tag]}`}
                  >
                    {notice.tag}
                  </span>
                  <span className="flex-1 text-xs leading-snug">{notice.title}</span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{notice.date}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Upcoming events */}
          <div className="glass rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                <CalendarRange className="h-5 w-5 text-primary" />
                Upcoming Events
              </h3>
              <a href="#notices" className="text-xs text-muted-foreground transition-colors hover:text-primary">
                View All →
              </a>
            </div>
            <ul className="space-y-4">
              {EVENTS.map((event) => (
                <li key={event.title} className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <span className="font-display text-base font-bold leading-none">{event.day}</span>
                    <span className="text-[9px] font-semibold tracking-widest">{event.mon}</span>
                  </span>
                  <span>
                    <span className="block text-xs font-semibold leading-snug">{event.title}</span>
                    <span className="block text-[10px] text-muted-foreground">{event.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Campus life */}
          <div id="campus-life" className="hero-panel scroll-mt-24 lg:min-h-[340px]">
            <img
              src={campusLife}
              alt="Students studying together on the campus lawn at dusk"
              loading="lazy"
              className="h-full w-full object-cover"
              width={1200}
              height={1000}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-media-overlay/85 via-media-overlay/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-on-media/25 bg-on-media/10 px-3 py-1 text-[10px] font-bold tracking-widest text-on-media backdrop-blur-md">
                <Sparkles className="h-3 w-3" />
                CAMPUS LIFE
              </span>
              <h3 className="font-display text-2xl font-semibold text-on-media">More Than Classrooms</h3>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-on-media/85">
                Clubs, events, innovation and a vibrant campus life — growth beyond the syllabus.
              </p>
            </div>
          </div>
        </div>
      </section></Reveal>

      <RecruiterBelt />

      {/* Footer stats */}
      <section className="relative z-10 border-t border-border/60 bg-background/60 backdrop-blur-md">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-6 px-4 py-8 md:grid-cols-5 md:px-6">
          {FOOTER_STATS.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <span className="icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <stat.icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold leading-tight"><AnimatedCounter value={stat.value} /></span>
                <span className="block text-[11px] text-muted-foreground">{stat.label}</span>
              </span>
            </div>
          ))}
          <p className="col-span-2 flex items-center justify-end font-display text-lg italic text-lavender md:col-span-1">
            Together Towards Success
          </p>
        </div>
      </section>

      {/* Footer / About */}
      <footer id="about" className="relative z-10 border-t border-border/60">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-4 px-4 py-10 text-center md:flex-row md:justify-between md:px-6 md:text-left">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" loading="lazy" className="h-9 w-9 rounded-lg" width={36} height={36} />
            <span className="leading-tight">
              <span className="block font-display font-semibold">EduNexus</span>
              <span className="block text-[10px] tracking-[0.3em] text-muted-foreground">
                LEARN · GROW · CONNECT
              </span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Built as an MCA Semester 1 mini-project · Student · Faculty · Admin roles
          </p>
          <p className="text-xs text-muted-foreground">© 2026 EduNexus</p>
        </div>
      </footer>
    </div>
  );
}
