import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), navigate: vi.fn(),
  eq: vi.fn(), clear: vi.fn(), cancelQueries: vi.fn(),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: mocks,
  from: () => ({ select: () => ({ eq: mocks.eq }) }),
} }));
vi.mock("@/components/campus-background", () => ({ CampusBackground: () => null }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => mocks }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
import { AuthPage } from "@/routes/auth";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: null } });
  mocks.signOut.mockResolvedValue({ error: null });
  mocks.eq.mockResolvedValue({ data: [{ role: "student" }], error: null });
});
afterEach(cleanup);
async function submit() {
  render(<AuthPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Create account" }));
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Test Student" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Create my account" }));
}
describe("signup confirmation behavior", () => {
  it("clears the automatic session and returns new accounts to sign in", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: {}, user: { id: "student-id" } }, error: null });
    await submit();
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/auth", replace: true }));
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.cancelQueries).toHaveBeenCalled();
    expect(mocks.clear).toHaveBeenCalled();
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });
  it("does not navigate before email verification when no session is returned", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null, user: { id: "student-id" } }, error: null });
    await submit();
    await screen.findByRole("heading", { name: "Check your email" });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("never opens an admin dashboard automatically after signup", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: {}, user: { id: "student-id" } }, error: null });
    mocks.eq.mockResolvedValue({ data: [{ role: "admin" }], error: null });
    await submit();
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalled());
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/auth", replace: true }));
    expect(mocks.eq).not.toHaveBeenCalled();
  });
});