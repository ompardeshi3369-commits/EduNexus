/** Landing-only decorative background: drifting aurora, blueprint compass rings and rising "knowledge" sparks. */
const SPARKS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 53) % 100,
  delay: (i * 1.7) % 14,
  dur: 12 + ((i * 7) % 10),
  size: 3 + (i % 4),
}));

export function LandingBackground() {
  return (
    <div aria-hidden="true" className="lb-root">
      <div className="lb-aurora lb-a1" />
      <div className="lb-aurora lb-a2" />
      <div className="lb-aurora lb-a3" />
      <svg className="lb-rings" viewBox="0 0 800 800">
        <g fill="none" stroke="currentColor">
          <circle cx="400" cy="400" r="380" strokeDasharray="2 10" />
          <circle cx="400" cy="400" r="300" strokeDasharray="40 12" opacity=".6" />
          <circle cx="400" cy="400" r="220" strokeDasharray="1 6" />
          <path d="M400 20V780M20 400H780" strokeDasharray="4 14" opacity=".5" />
          <path d="M400 100 L540 520 L260 520 Z" opacity=".35" />
        </g>
      </svg>
      <div className="lb-dots" />
      {SPARKS.map((s, i) => (
        <span key={i} className="lb-spark" style={{ left: `${s.left}%`, width: s.size, height: s.size, animationDelay: `-${s.delay}s`, animationDuration: `${s.dur}s` }} />
      ))}
    </div>
  );
}
