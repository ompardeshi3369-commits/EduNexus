import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle, themeBootScript } from "@/components/theme-toggle";

beforeEach(() => { localStorage.clear(); document.documentElement.classList.remove("dark"); });
afterEach(cleanup);

describe("shared campus theme", () => {
  it("opens light when no dark preference was saved", () => {
    document.documentElement.classList.add("dark");
    window.eval(themeBootScript);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
  it("restores an explicitly saved dark preference", () => {
    localStorage.setItem("edunexus-theme", "dark");
    window.eval(themeBootScript);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
  it("synchronizes switches and remembers light after switching back", async () => {
    render(<><ThemeToggle /><ThemeToggle /></>);
    const first = screen.getAllByRole("button", { name: "Switch to dark mode" })[0];
    if (!first) throw new Error("Theme switch missing");
    fireEvent.click(first);
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Switch to light mode" })).toHaveLength(2));
    expect(localStorage.getItem("edunexus-theme")).toBe("dark");
    const second = screen.getAllByRole("button", { name: "Switch to light mode" })[1];
    if (!second) throw new Error("Second theme switch missing");
    fireEvent.click(second);
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Switch to dark mode" })).toHaveLength(2));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("edunexus-theme")).toBe("light");
  });
  it("updates when another tab changes the preference", async () => {
    render(<ThemeToggle />);
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "edunexus-theme", newValue: "dark" })); });
    await waitFor(() => expect(screen.getByRole("button", { name: "Switch to light mode" })).toHaveAttribute("aria-pressed", "true"));
  });
});