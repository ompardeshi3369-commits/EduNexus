import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ roles: ["faculty"] as string[] }));
vi.mock("@/hooks/use-me", () => ({ useMe: () => ({ loading: false, roles: mocks.roles, user: { email: "teacher@example.com" }, profile: { full_name: "Teacher" } }) }));
vi.mock("@/components/campus-background", () => ({ CampusBackground: () => null }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  useNavigate: () => vi.fn(),
  Navigate: ({ to }: { to: string }) => <div role="status">{to}</div>,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
import { FacultyWorkspace } from "@/routes/_authenticated/faculty";
afterEach(cleanup);
describe("Faculty workspace access", () => {
  it("keeps students in the student dashboard", () => {
    mocks.roles = ["student"];
    render(<FacultyWorkspace />);
    expect(screen.getByRole("status")).toHaveTextContent("/dashboard");
  });
  it("keeps admins in administration", () => {
    mocks.roles = ["admin"];
    render(<FacultyWorkspace />);
    expect(screen.getByRole("status")).toHaveTextContent("/admin");
  });
  it("does not admit an unapproved account", () => {
    mocks.roles = [];
    render(<FacultyWorkspace />);
    expect(screen.getByRole("status")).toHaveTextContent("/auth");
  });
});