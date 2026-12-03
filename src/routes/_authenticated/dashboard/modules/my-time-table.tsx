import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/module-page";
import { ExportButtons } from "@/components/export-buttons";
import { Reveal } from "@/hooks/use-reveal";
import { pageHead } from "@/lib/page-head";
import { DAYS, DIVISIONS, DIVISION_IDS, DEFAULT_DIVISION, TIMETABLE_WEF, asDivision, timetableDayIndex, type DivisionId } from "@/lib/timetable";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/dashboard/modules/my-time-table")({
  head: () => pageHead("My Time Table", "View the EduNexus weekly class timetable, faculty and rooms."),
  component: TimeTablePage,
});

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="ml-auto flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary" aria-live="off">
      <span>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
      <span className="h-1 w-1 rounded-full bg-primary" />
      <span className="tabular-nums">{now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })}</span>
    </span>
  );
}

function TimeTablePage() {
  const todayIdx = timetableDayIndex(new Date());
  const me = useMe();
  const [division, setDivision] = useState<DivisionId>(DEFAULT_DIVISION);
  const [mine, setMine] = useState<DivisionId | null>(null);
  useEffect(() => {
    const d = asDivision(me.profile?.division);
    if (d) { setMine(d); setDivision(d); }
  }, [me.profile?.division]);
  const div = DIVISIONS[division];
  const COURSES = div.courses;
  const PERIODS = div.periods;

  return (
    <ModulePage
      title="My Time Table"
      subtitle={`MCA-I (Sem I) · Division ${div.id} · Class room ${div.room} · Coordinator: ${div.coordinator}`}
      icon={CalendarDays}
    >
      <div className="glass flex flex-wrap items-center gap-2 rounded-2xl p-2" role="tablist" aria-label="Choose division">
        <span className="px-2 text-xs font-semibold tracking-[0.2em] text-muted-foreground">DIVISION</span>
        {DIVISION_IDS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={division === id} onClick={() => setDivision(id)}
            className={`rounded-xl px-4 py-1.5 text-sm font-semibold transition ${division === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
            {id}{mine === id ? " · Mine" : ""}
          </button>
        ))}
        {!mine && <span className="ml-auto px-2 text-[11px] text-muted-foreground">Tip: set your division in Profile to open your class automatically.</span>}
      </div>
      <Reveal>
        <div className="glass overflow-hidden rounded-3xl">
          <div className="flex flex-wrap items-center gap-3 border-b border-border/60 px-5 py-4">
            <ExportButtons build={() => ({ title: `My Time Table - MCA-I Division ${div.id}`, subtitle: `Class room ${div.room} · W.E.F. ${TIMETABLE_WEF}`, tables: [{ columns: ["Time", ...DAYS], rows: PERIODS.map(p => "breakLabel" in p ? [p.time, ...DAYS.map(() => p.breakLabel)] : [p.time, ...p.slots.map(sl => sl ? `${COURSES[sl.course]?.name ?? sl.course} (${COURSES[sl.course]?.faculty ?? ""}) ${sl.room}` : "-")]) }] })} />
            <Clock className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
              ACADEMIC YEAR 2026-27 · W.E.F. {TIMETABLE_WEF}
            </span>
            <LiveClock />
          </div>
          <div className="overflow-x-auto p-4">
            <div className="min-w-[900px]">
              {/* Day header row */}
              <div className="mb-2 grid grid-cols-[130px_repeat(6,1fr)] gap-2">
                <div />
                {DAYS.map((day, i) => (
                  <div
                    key={day}
                    className={`rounded-xl py-2 text-center text-xs font-bold tracking-widest ${
                      i === todayIdx ? "bg-primary text-primary-foreground shadow-[0_0_20px_-6px_var(--ring)]" : "text-muted-foreground"
                    }`}
                  >
                    {day.toUpperCase()}
                  </div>
                ))}
              </div>
              {/* Period rows */}
              {PERIODS.map((period, r) =>
                "breakLabel" in period ? (
                  <div key={period.time} className="mb-2 grid grid-cols-[130px_1fr] gap-2">
                    <div className="flex items-center rounded-xl bg-muted/60 px-3 py-2 text-[11px] font-semibold text-muted-foreground">{period.time}</div>
                    <div className="flex items-center justify-center rounded-xl border border-dashed border-primary/30 bg-primary/5 py-2 text-[11px] font-bold tracking-[0.3em] text-primary">{period.breakLabel.toUpperCase()}</div>
                  </div>
                ) : (
                <div key={period.time} className="mb-2 grid grid-cols-[130px_repeat(6,1fr)] gap-2">
                  <div className="flex items-center rounded-xl bg-muted/60 px-3 py-3 text-[11px] font-semibold text-muted-foreground">
                    {period.time}
                  </div>
                  {period.slots.map((slot, c) => {
                    const course = slot ? COURSES[slot.course] : undefined;
                    return slot && course ? (
                      <div
                        key={`${r}-${c}`}
                        className={`${course.grad} animate-fade-up rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_-8px_var(--ring)] ${c === todayIdx ? "ring-2 ring-primary/40" : ""}`}
                        style={{ animationDelay: `${(r * 6 + c) * 30}ms` }}
                        title={course.code}
                      >
                        <p className="text-xs font-bold leading-tight">{course.name}</p>
                        <p className="mt-1 text-[10px] opacity-80">{course.faculty}</p>
                        <p className="mt-1 flex items-center gap-1 text-[10px] opacity-70">
                          <MapPin className="h-2.5 w-2.5" /> {slot.room}
                        </p>
                      </div>
                    ) : (
                      <div key={`${r}-${c}`} className="rounded-xl border border-dashed border-border/70 bg-background/40 p-3">
                        <p className="text-center text-[10px] font-semibold tracking-widest text-muted-foreground/70">FREE</p>
                      </div>
                    );
                  })}
                </div>
                ),
              )}
            </div>
          </div>
        </div>
      </Reveal>
      <p className="text-center text-[11px] text-muted-foreground">Highlighted column shows today's schedule.</p>
      <Reveal>
        <div className="glass overflow-hidden rounded-3xl">
          <div className="border-b border-border/60 px-5 py-4 text-xs font-semibold tracking-[0.2em] text-muted-foreground">COURSES & TEACHERS</div>
          <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(COURSES).filter(([key]) => key !== "MENTOR").map(([key, course]) => (
              <div key={key} className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/50 p-3">
                <span className={`${course.grad} shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold`}>{key === "ELECTIVE" ? "EL-I" : key}</span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-snug">{course.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{course.faculty}</p>
                  {course.code && <p className="mt-0.5 text-[10px] text-muted-foreground/70">{course.code}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </ModulePage>
  );
}
