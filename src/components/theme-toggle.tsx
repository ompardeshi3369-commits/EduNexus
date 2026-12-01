import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "edunexus-theme";

/** Runs before paint (inlined in the document head) so the saved theme never flashes. */
export const themeBootScript = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("${STORAGE_KEY}")==="dark")}catch(e){document.documentElement.classList.remove("dark")}`;

/** Light/dark switch; remembers the choice on this device. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const syncStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) document.documentElement.classList.toggle("dark", event.newValue === "dark");
    };
    window.addEventListener("storage", syncStorage);
    return () => { observer.disconnect(); window.removeEventListener("storage", syncStorage); };
  }, []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem(STORAGE_KEY, next ? "dark" : "light"); } catch { /* storage unavailable */ }
  };

  return (
    <Button
      variant="outline"
      size="icon"
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "theme-toggle inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-glass text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      <span className="theme-toggle-icon" data-dark={dark} aria-hidden="true">
        {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </span>
    </Button>
  );
}
