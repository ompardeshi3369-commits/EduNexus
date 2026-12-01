import { useRef, useState } from "react";

type NavLinkItem = { label: string; href: string };
type Pill = { left: number; width: number; visible: boolean };

/** Menu with one soft highlight that glides between links and pops on click. */
export function DockNav({ links }: { links: NavLinkItem[] }) {
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<Pill>({ left: 0, width: 0, visible: false });
  const [popKey, setPopKey] = useState(0);

  const moveTo = (target: HTMLElement) => {
    const box = nav.current?.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    if (box) setPill({ left: rect.left - box.left, width: rect.width, visible: true });
  };

  return (
    <nav
      ref={nav}
      aria-label="Main navigation"
      className="glide-nav relative hidden items-center gap-1 text-sm text-muted-foreground lg:flex"
      onPointerLeave={() => setPill((current) => ({ ...current, visible: false }))}
    >
      <span
        key={popKey}
        aria-hidden="true"
        className="glide-pill"
        data-visible={pill.visible}
        data-pop={popKey > 0}
        style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
      />
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          className="glide-link relative z-10 rounded-full px-4 py-2 focus-visible:outline-2 focus-visible:outline-ring"
          onPointerEnter={(event) => moveTo(event.currentTarget)}
          onFocus={(event) => moveTo(event.currentTarget)}
          onBlur={() => setPill((current) => ({ ...current, visible: false }))}
          onClick={(event) => { moveTo(event.currentTarget); setPopKey((key) => key + 1); }}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
