import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CAMPUS_MODULES } from "@/lib/modules";
import { FacultyModuleEmblem } from "@/components/faculty-module-emblem";

/** Shared hero header for dashboard module pages — glass banner + icon tile. */
export function ModulePage({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  const modIndex = CAMPUS_MODULES.findIndex((mod) => mod.title.toLowerCase().replace(/s$/, "") === title.toLowerCase().replace(/s$/, ""));
  const mod = modIndex >= 0 ? CAMPUS_MODULES[modIndex] : undefined;
  return (
    <div className="space-y-6">
      <div className="glass-strong animate-fade-up relative overflow-hidden rounded-3xl p-6 md:p-7">
        <div aria-hidden className="campus-header-rule" />
        <div className="relative flex items-center gap-4">
          {mod ? (
            <FacultyModuleEmblem slug={mod.slug} icon={mod.icon} tone={(modIndex % 6) + 1} />
          ) : (
            <span className="icon-tile animate-pulse-ring flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl">
              <Icon className="h-7 w-7" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
