import saraswatiMaa from "@/assets/saraswati-maa.png";

const NOTES = [
  { text: "“Knowledge is power.”", x: 8, y: 18, r: -6, d: 0 },
  { text: "“Dream big, work hard.”", x: 74, y: 14, r: 5, d: -3 },
  { text: "“Learn today, lead tomorrow.”", x: 66, y: 78, r: -4, d: -6 },
  { text: "“Education is the key to success.”", x: 4, y: 72, r: 3, d: -9 },
  { text: "“Stay curious.”", x: 44, y: 90, r: -2, d: -12 },
  { text: "“Hard work beats talent.”", x: 80, y: 46, r: 7, d: -15 },
  { text: "“Small steps, big dreams.”", x: 3, y: 45, r: -8, d: -18 },
];

/** Notebook (light) / chalkboard (dark) backdrop: ruled lines, margin and softly appearing handwritten quotes. */
function StudyNotebook() {
  return (
    <div className="notebook-backdrop">
      <div className="notebook-rules" />
      <span className="notebook-margin" />
      <svg className="notebook-doodles" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice">
        <circle cx="1300" cy="230" r="46" /><path d="M1254 230h92M1300 184v92" />
        <path d="M120 820l40-70 40 70z" /><path d="M1180 640c30-40 70-40 100 0s70 40 100 0" />
      </svg>
      <div className="notebook-saraswati-wrap">
        <span className="notebook-saraswati-sun" />
        <img className="notebook-saraswati" src={saraswatiMaa} alt="" loading="lazy" width={768} height={1024} />
      </div>
      {NOTES.map((n) => (
        <span key={n.text} className="notebook-note" style={{ left: `${n.x}%`, top: `${n.y}%`, rotate: `${n.r}deg`, animationDelay: `${n.d}s` }}>{n.text}</span>
      ))}
    </div>
  );
}

export function CampusBackground() {
  return <div aria-hidden="true" className="campus-background"><StudyNotebook /></div>;
}
