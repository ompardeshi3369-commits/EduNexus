import { SUB_SECTION_ICONS } from "@/lib/sub-section-icons";
import { FacultyModuleEmblem } from "@/components/faculty-module-emblem";
import { useRef, useState, type MouseEvent } from "react";
import { ArrowRight, FileText, Sparkles, X } from "lucide-react";
import { ModulePage } from "@/components/module-page";
import { getModule } from "@/lib/modules";
import { cn } from "@/lib/utils";

function OrbitCard({ label, index, active, onClick }: { label: string; index: number; active: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const move = (e: MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`;
    el.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--my", `${(y + 0.5) * 100}%`);
  };
  const leave = () => ref.current && (ref.current.style.transform = "");
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipples((p) => [...p, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setTimeout(() => setRipples((p) => p.filter((q) => q.id !== id)), 700);
    onClick();
  };

  return (
    <button
      ref={ref}
      type="button"
      onMouseMove={move}
      onMouseLeave={leave}
      onClick={click}
      style={{ animationDelay: `${index * 80}ms` }}
      className={cn("orbit-card group block w-full text-left", active && "shadow-[var(--shadow-glow)]")}
    >
      <div className="orbit-inner flex h-full min-h-36 flex-col justify-between p-5">
        <span
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: "radial-gradient(220px circle at var(--mx,50%) var(--my,50%), color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)" }}
        />
        <span className="pointer-events-none absolute -bottom-6 -right-2 font-display text-8xl font-bold text-primary/[0.06] transition-all duration-500 group-hover:-translate-y-2 group-hover:text-primary/[0.12]">
          {String(index + 1).padStart(2, "0")}
        </span>
        {ripples.map((r) => (
          <span key={r.id} className="ripple pointer-events-none absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/30" style={{ left: r.x, top: r.y }} />
        ))}
        <div className="relative flex items-start justify-between">
          <FacultyModuleEmblem slug={`sub-${index}`} icon={SUB_SECTION_ICONS[label] ?? FileText} tone={(index % 6) + 1} small />
          {active && <Sparkles className="h-4 w-4 animate-pulse text-primary" />}
        </div>
        <div className="relative mt-6 flex items-end justify-between gap-2">
          <span className="font-display text-base font-semibold leading-snug">{label}</span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" />
          </span>
        </div>
      </div>
    </button>
  );
}

/** Grid of sub-page cards inside a section (no search box). */
export function SectionLinks({ links }: { links: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l, i) => (
          <OrbitCard key={l} label={l} index={i} active={open === l} onClick={() => setOpen(open === l ? null : l)} />
        ))}
      </div>
      {open && (
        <div key={open} className="glass-strong animate-fade-up relative overflow-hidden rounded-3xl p-6">
          <div className="animate-shimmer pointer-events-none absolute inset-0" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold">{open}</h3>
              <p className="mt-1 text-sm text-muted-foreground">No records found yet. This page will fill in once the college adds data.</p>
            </div>
            <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="rounded-full p-1.5 text-muted-foreground transition hover:rotate-90 hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SectionHub({ slug }: { slug: string }) {
  const mod = getModule(slug)!;
  return (
    <ModulePage title={mod.title} subtitle={mod.description} icon={mod.icon}>
      <SectionLinks links={mod.links ?? []} />
    </ModulePage>
  );
}
