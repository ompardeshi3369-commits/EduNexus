import { Link } from "@tanstack/react-router";
import {
  ArrowRight, Bell, BookOpen, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck,
  FileDown, FlaskConical, GraduationCap, Library, Mic, MessagesSquare, Monitor,
  ShieldCheck, Trophy, UserCheck, Users,
} from "lucide-react";
import { Reveal } from "@/hooks/use-reveal";
import classroomImg from "@/assets/campus-classroom.jpg";
import campusLife from "@/assets/campus-life.jpg";
import libraryImg from "@/assets/campus-library.jpg";
import examImg from "@/assets/campus-exam.jpg";
import labImg from "@/assets/campus-lab.jpg";
import mentoringImg from "@/assets/campus-mentoring.jpg";
import campusHero from "@/assets/campus-hero.jpg";
import authCampus from "@/assets/auth-campus.jpg";
import deptMca from "@/assets/dept-mca.jpg";
import deptLabs from "@/assets/dept-labs.jpg";
import deptLibrary from "@/assets/dept-library.jpg";
import deptPlacements from "@/assets/dept-placements.jpg";
import deptClubs from "@/assets/dept-clubs.jpg";
import deptAlumni from "@/assets/dept-alumni.jpg";

const FAN = [
  { icon: CalendarDays, img: classroomImg, title: "Timetable", line: "Mon · 09:15 DBMS — Lab 2", tone: 1 },
  { icon: UserCheck, img: campusLife, title: "Attendance", line: "86% this semester", tone: 2 },
  { icon: BookOpen, img: libraryImg, title: "Study Notes", line: "Unit 3 · Java OOP.pdf", tone: 3 },
  { icon: CalendarClock, img: examImg, title: "Examinations", line: "Internal test · 2 Dec", tone: 4 },
  { icon: ClipboardCheck, img: labImg, title: "Assignments", line: "DS mini task due Fri", tone: 5 },
  { icon: MessagesSquare, img: mentoringImg, title: "Faculty Connect", line: "Ask your mentor", tone: 1 },
  { icon: Bell, img: campusHero, title: "Notices", line: "Cultural fest 2026", tone: 2 },
  { icon: Trophy, img: authCampus, title: "Certificates", line: "NPTEL · Cloud", tone: 3 },
];

const STACK = [
  { tag: "STUDENTS", title: "Your whole semester", em: "in one place", body: "Timetable with teacher names, attendance progress, notes, assignments, exams and a profile that faculty can view.", icon: GraduationCap, tone: 3, points: ["Live timetable & today's lectures", "Attendance percentage tracker", "Editable academic profile"] },
  { tag: "FACULTY", title: "Teach more,", em: "manage less", body: "Take attendance by voice, plan lectures, record what was taught in each division and export reports to PDF or Word.", icon: Mic, tone: 2, points: ["“Roll number 1, present” voice attendance", "Course plans & lectures conducted", "One-click PDF / Word export"] },
  { tag: "ADMIN", title: "Run the campus", em: "with control", body: "Approve faculty, issue secure invite codes, manage admins and review faculty sign-in activity.", icon: ShieldCheck, tone: 5, points: ["Single-use staff invitations", "Faculty info & activity review", "Role-protected access"] },
  { tag: "CAMPUS", title: "More than", em: "classrooms", body: "Notices, events, clubs and campus life — everything that happens on campus reaches every student on time.", icon: Users, tone: 1, points: ["Notice board & upcoming events", "Clubs, fests & seminars", "Placements and alumni talks"] },
];

const BENTO = [
  { icon: Mic, title: "Voice attendance", body: "Faculty speak roll numbers; the list fills itself and waits for review before saving.", wide: true },
  { icon: FileDown, title: "PDF & Word export", body: "Attendance, academics and timetables ready to print." },
  { icon: CalendarDays, title: "Live timetable", body: "Today highlighted with a live clock and room numbers." },
  { icon: Library, title: "Resource sharing", body: "Notes, PPTs and PDFs shared by faculty for each division.", wide: true },
];

const DEPTS = [
  { img: deptMca, icon: Monitor, name: "MCA", sub: "Computer Applications" },
  { img: deptLabs, icon: FlaskConical, name: "Labs", sub: "6 computing labs" },
  { img: deptLibrary, icon: Library, name: "Library", sub: "Huge collection of books" },
  { img: deptPlacements, icon: Trophy, name: "Placements", sub: "Highest package 15.11 LPA" },
  { img: deptClubs, icon: Users, name: "Clubs", sub: "Orbitx & student clubs" },
  { img: deptAlumni, icon: GraduationCap, name: "Alumni", sub: "At Credit Suisse, PubMatic, TCS" },
];

export function LandingShowcase() {
  return (
    <>
      {/* Fanned module cards */}
      <section id="modules" className="relative z-10 scroll-mt-24 py-16">
        <Reveal>
          <div className="mx-auto max-w-3xl px-4 text-center">
            <p className="text-xs font-semibold tracking-[0.3em] text-lavender">EVERYTHING IN ONE NEXUS</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-5xl">
              Every college service, <span className="text-primary">one portal</span>
            </h2>
          </div>
        </Reveal>
        <div className="ls-fan-viewport mt-10" aria-label="EduNexus modules">
          <div className="ls-fan-track">
            {[...FAN, ...FAN].map((c, i) => (
              <article key={i} className={`ls-fan-card ls-tone-${c.tone}`} aria-hidden={i >= FAN.length}>
                <div className="ls-fan-photo"><img src={c.img} alt="" loading="lazy" /></div>
                <span className="ls-fan-icon"><c.icon className="h-6 w-6" /></span>
                <div>
                  <h3 className="font-display text-xl font-semibold">{c.title}</h3>
                  <p className="mt-1 text-xs opacity-80">{c.line}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky stacking role cards */}
      <section className="relative z-10 mx-auto max-w-[1200px] px-4 pb-10 md:px-6">
        {STACK.map((s, i) => (
          <div key={s.tag} className="ls-stack-item" style={{ top: `${88 + i * 22}px` }}>
            <div className={`ls-stack-card ls-tone-${s.tone}`}>
              <div className="relative z-10">
                <span className="ls-chip">{s.tag}</span>
                <h3 className="mt-4 font-display text-3xl font-semibold leading-tight md:text-4xl">
                  {s.title} <span className="font-normal opacity-80">{s.em}</span>
                </h3>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                <Link to="/auth" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
                  Open portal <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="ls-mock relative z-10">
                <div className="ls-mock-bar"><i /><i /><i /><span className="ml-2 text-[10px] text-muted-foreground">edunexus · {s.tag.toLowerCase()}</span></div>
                <div className="flex items-center gap-3 p-4">
                  <span className="ls-fan-icon"><s.icon className="h-5 w-5" /></span>
                  <span className="font-semibold">{s.tag.charAt(0) + s.tag.slice(1).toLowerCase()} workspace</span>
                </div>
                <ul className="space-y-2 px-4 pb-5">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 rounded-xl bg-background/60 px-3 py-2.5 text-xs">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Bento features */}
      <Reveal>
        <section className="relative z-10 mx-auto max-w-[1200px] px-4 py-14 md:px-6">
          <h2 className="mb-8 text-center font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Built for <span className="text-primary">real classrooms</span>
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {BENTO.map((b) => (
              <div key={b.title} className={`ls-bento glass rounded-3xl p-6 ${b.wide ? "md:col-span-2" : ""}`}>
                <span className="ls-fan-icon"><b.icon className="h-5 w-5" /></span>
                <h3 className="mt-5 font-display text-xl font-semibold">{b.title}</h3>
                <p className="mt-2 max-w-sm text-sm text-muted-foreground">{b.body}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Campus at a glance */}
      <Reveal>
        <section className="relative z-10 mx-auto max-w-[1200px] px-4 pb-14 md:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Our campus, <span className="text-primary">at a glance</span>
            </h2>
            <p className="mt-2 text-sm font-semibold tracking-wide text-foreground">Zeal College of Engineering &amp; Research, Pune</p>
            <p className="mt-1 text-sm text-muted-foreground">Departments, facilities and opportunities every student can explore.</p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {DEPTS.map((d) => (
              <div key={d.name} className="ls-dept relative flex min-h-56 flex-col items-center justify-end overflow-hidden rounded-3xl px-4 py-6 text-center">
                <img src={d.img} alt={`${d.name} at Zeal College`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-media-overlay/90 via-media-overlay/40 to-transparent" />
                <d.icon className="relative h-7 w-7 text-on-media" />
                <span className="relative mt-2 font-display text-2xl font-semibold text-on-media">{d.name}</span>
                <span className="relative mt-1 text-[11px] text-on-media/85">{d.sub}</span>
              </div>
            ))}
          </div>
        </section>
      </Reveal>
    </>
  );
}
