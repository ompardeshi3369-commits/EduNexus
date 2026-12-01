const ROW_A = ["Credit Suisse", "PubMatic", "TCS Digital", "Capgemini", "Thoughtworks", "Naukri.com"];
const ROW_B = ["HepcoMotion", "PTC", "Worldline", "Futurense", "24x7 Software", "Infeanet Digital"];

function Row({ names, reverse }: { names: string[]; reverse?: boolean }) {
  return (
    <div className="rb-row">
      <div className={`rb-track ${reverse ? "rb-reverse" : ""}`}>
        {[...names, ...names, ...names, ...names].map((n, i) => (
          <span key={i} className="rb-chip" aria-hidden={i >= names.length}>
            <span className="rb-dot" />{n}
          </span>
        ))}
      </div>
    </div>
  );
}

export function RecruiterBelt() {
  return (
    <section className="relative z-10 py-12" aria-label="Companies that recruited Zeal College students">
      <div className="mb-8 px-4 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-lavender">OUR RECRUITERS</p>
        <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
          Where our students <span className="text-primary">get placed</span>
        </h2>
      </div>
      <div className="space-y-4">
        <Row names={ROW_A} />
        <Row names={ROW_B} reverse />
      </div>
    </section>
  );
}
