import { useEffect, useRef } from "react";

/** Large heading whose letters fill with colour one by one as the section scrolls through the viewport. */
export function ScrollFillText({ text, sub }: { text: string; sub?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const chars = Array.from(root.querySelectorAll<HTMLSpanElement>(".sft-char"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      chars.forEach((c) => c.classList.add("is-on"));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.6 + r.height * 0.5)));
      const n = Math.round(p * chars.length);
      chars.forEach((c, i) => c.classList.toggle("is-on", i < n));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="relative z-10 mx-auto max-w-[1200px] px-4 py-20 text-center md:px-6 md:py-28">
      <div ref={ref}>
        <h2 aria-label={text} className="font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl md:text-7xl">
          {text.split(" ").map((word, w) => (
            <span key={w} aria-hidden="true" className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch, i) => <span key={i} className="sft-char">{ch}</span>)}
              {"\u00A0"}
            </span>
          ))}
        </h2>
        {sub && <p className="mx-auto mt-6 max-w-xl text-sm text-muted-foreground md:text-base">{sub}</p>}
      </div>
    </section>
  );
}
