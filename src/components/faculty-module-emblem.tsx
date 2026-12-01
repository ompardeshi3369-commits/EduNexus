import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * Faculty "crest" emblem: a morphing liquid seal in the module's own colour,
 * a rotating ring with an orbiting satellite, and a custom glyph with its own motion.
 */
const GLYPHS: Record<string, ReactNode> = {
  academics: <>
    <path d="M16 10.5C12.5 8 8.5 7.5 5 8.5v14c3.5-1 7.5-.5 11 2" />
    <path d="M16 10.5c3.5-2.5 7.5-3 11-2v14c-3.5-1-7.5-.5-11 2Z" />
    <path className="fxe-page" d="M16 10.5c2.6-1.8 5.4-2.4 8-2.3v13.6c-2.6 0-5.4.6-8 2.4" />
    <path className="fxe-spark" d="M24 2.5v3M22.5 4h3" />
  </>,
  timetable: <>
    <rect x="5" y="7" width="22" height="20" rx="3.5" />
    <path d="M5 12.5h22M11 4.5v5M21 4.5v5" />
    <path className="fxe-faint" d="M10 17h2M15 17h2M20 17h2M10 22h2M15 22h2" />
    <rect className="fxe-cell" x="9" y="15.5" width="4" height="3.2" rx="1" />
  </>,
  timesheet: <>
    <rect x="7" y="6" width="18" height="22" rx="3" />
    <path d="M12 4h8v4h-8Z" />
    <path className="fxe-faint" d="M16.5 14h5M16.5 19h5M16.5 24h3" />
    <path className="fxe-tick fxe-tick-1" d="m10.5 14 1.3 1.3 2.2-2.6" />
    <path className="fxe-tick fxe-tick-2" d="m10.5 19 1.3 1.3 2.2-2.6" />
    <path className="fxe-tick fxe-tick-3" d="m10.5 24 1.3 1.3 2.2-2.6" />
  </>,
  "resource-sharing": <>
    <path d="M4.5 11V24a2.5 2.5 0 0 0 2.5 2.5h18a2.5 2.5 0 0 0 2.5-2.5V13.5A2.5 2.5 0 0 0 25 11h-9l-2.5-3H7A2.5 2.5 0 0 0 4.5 10.5Z" />
    <g className="fxe-lift"><path d="M16 23v-8M12.5 18.5 16 15l3.5 3.5" /></g>
    <path className="fxe-spark" d="M24 3.5v3M22.5 5h3" />
  </>,
  feedback: <>
    <path d="M6.5 6h19A2.5 2.5 0 0 1 28 8.5v12a2.5 2.5 0 0 1-2.5 2.5H14l-6 4.5V23H6.5A2.5 2.5 0 0 1 4 20.5v-12A2.5 2.5 0 0 1 6.5 6Z" />
    <path className="fxe-star" d="m16 9.5 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" />
  </>,
};

/** Same crest for any module: pass a Lucide icon for modules without a custom glyph, and a tone (1–6) for its colour pair. */
export function FacultyModuleEmblem({ slug, icon: Icon, tone, small }: { slug: string; icon?: LucideIcon; tone?: number; small?: boolean }) {
  return <span aria-hidden="true" className={small ? "fxe fxe-sm" : "fxe"} data-module={slug} data-tone={tone}>
    <span className="fxe-halo" />
    <svg viewBox="0 0 100 100" className="fxe-ring"><circle cx="50" cy="50" r="46" /></svg>
    <span className="fxe-orbit"><span className="fxe-satellite" /></span>
    <span className="fxe-blob" />
    {GLYPHS[slug] ? <svg viewBox="0 0 32 32" fill="none" className="fxe-glyph">{GLYPHS[slug]}</svg> : Icon ? <Icon className="fxe-glyph fxe-icon" strokeWidth={1.9} /> : null}
  </span>;
}
