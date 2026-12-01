import { useEffect, useRef, useState } from "react";

const PROMISES = ["Build Tomorrow", "Create Your Future", "Grow Together", "Achieve More"];

export function RotatingHeadline() {
  const container = useRef<HTMLSpanElement>(null);
  const measures = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [layout, setLayout] = useState<{ widths: number[]; fontSize: number } | null>(null);

  useEffect(() => {
    const element = container.current;
    const samples = measures.current;
    if (!element || !samples) return;
    const measure = () => {
      const widths = Array.from(samples.children).map((child) => child.getBoundingClientRect().width);
      const scale = Math.min(1, element.clientWidth / Math.max(...widths, 1));
      setLayout({ widths: widths.map((width) => width * scale), fontSize: parseFloat(getComputedStyle(samples).fontSize) * scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (timer) clearInterval(timer);
      if (motion.matches) {
        setActive(0);
        setPrevious(null);
        return;
      }
      timer = setInterval(() => {
        setActive((current) => {
          setPrevious(current);
          return (current + 1) % PROMISES.length;
        });
      }, 2200);
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      if (timer) clearInterval(timer);
      motion.removeEventListener("change", start);
    };
  }, []);

  return (
    <span ref={container} className="rotating-headline">
      <span className="sr-only">Build Tomorrow</span>
      <span ref={measures} className="rotating-headline-measures" aria-hidden="true">
        {PROMISES.map((promise) => <span key={promise}>{promise}</span>)}
      </span>
      <span className="rotating-headline-track" aria-hidden="true" style={layout ? { width: layout.widths[active], fontSize: layout.fontSize } : undefined}>
        {previous !== null && <span key={`out-${previous}-${active}`} className="rotating-headline-phrase rotating-headline-out text-headline-gradient">{PROMISES[previous]}</span>}
        <span key={`in-${active}`} className={`rotating-headline-phrase text-headline-gradient ${previous === null ? "rotating-headline-first" : "rotating-headline-in"}`}>{PROMISES[active]}</span>
      </span>
    </span>
  );
}