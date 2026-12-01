import { useEffect, useState } from "react";

/** Cycles phrases; each letter rolls up with blur, staggered left to right. */
export function LetterRoll({ phrases, interval = 3000 }: { phrases: string[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (reduced || phrases.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % phrases.length), interval);
    return () => window.clearInterval(id);
  }, [reduced, phrases.length, interval]);

  const text = phrases[index] ?? "";
  return (
    <span className="letter-roll" aria-live="polite">
      <span className="sr-only">{text}</span>
      <span key={index} aria-hidden="true" className="inline-block whitespace-nowrap">
        {Array.from(text).map((char, i) => (
          <span key={i} className="letter-roll-char" style={{ animationDelay: `${i * 28}ms` }}>
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </span>
    </span>
  );
}
