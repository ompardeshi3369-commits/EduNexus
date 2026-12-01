import { useEffect, useRef, useState } from "react";

/** Keeps the final value accessible and preserves the number's layout while animating. */
export function AnimatedCounter({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const element = ref.current;
    const match = value.match(/^([\d,]+)(.*)$/);
    const numericPart = match?.[1];
    if (!element || !numericPart || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(numericPart.replaceAll(",", ""));
    const suffix = match?.[2] ?? "";
    const format = (number: number) => `${value.includes(",") ? number.toLocaleString("en-US") : number}${suffix}`;
    let frame = 0;
    const animate = () => {
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min((now - start) / 1100, 1);
        setDisplay(format(Math.round(target * (1 - (1 - progress) ** 3))));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    if (typeof IntersectionObserver === "undefined") {
      animate();
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        observer.disconnect();
        animate();
      }
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);

  return (
    <span ref={ref} className="counter-value">
      <span className="invisible" aria-hidden="true">{value}</span>
      <span className="absolute inset-0" aria-hidden="true">{display}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}