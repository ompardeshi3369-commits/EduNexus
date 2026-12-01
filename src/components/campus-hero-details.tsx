/** Decorative reference details stay local to the public homepage. */
export function CampusHeroOutline() {
  return <svg className="homepage-campus-outline" viewBox="0 0 560 126" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M8 113Q265 101 548 116M36 109V75L123 62V108M123 108V52L235 38V106M235 106V42L302 23L365 43V108M229 43L302 14L372 43ZM248 47H354M248 98H354M246 106H358M365 108V61L459 72V111M459 110V85L500 90V112" />
      <path d="M265 49V97M277 49V97M291 49V97M303 49V97M319 49V97M331 49V97M345 49V97M300 67H318V98" />
      {[52, 77, 101, 140, 166, 192, 216, 382, 407, 432, 473].map((x) => <g key={x}><path d={`M${x} 78h9v11h-9ZM${x} 96h9v10h-9Z`} /></g>)}
      <path d="M19 112V53M19 82L8 69M19 72L31 59M18 64L9 53M526 112V44M526 77L508 64M526 64L541 52M526 53L517 41" />
      <path d="M5 66l5-6 7 7-6 6ZM24 56l6-6 7 6-6 7ZM7 49l4-5 6 6-5 5ZM506 59l8-6 8 8-8 6ZM535 47l7-5 8 7-8 6ZM513 35l7-4 6 6-7 5Z" />
    </g>
  </svg>;
}

export function CampusHeroCap() {
  return <svg className="homepage-floating-cap" viewBox="0 0 90 65" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M6 28L49 9L84 22L42 41ZM24 36L27 49Q45 57 66 40L65 29M76 25L81 47M79 46L77 53M81 46L84 52" />
    </g>
  </svg>;
}