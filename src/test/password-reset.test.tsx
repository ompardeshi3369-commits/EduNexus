import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), getUser: vi.fn(), updateUser: vi.fn(), navigate: vi.fn(),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: mocks } }));
vi.mock("@/components/campus-background", () => ({ CampusBackground: () => null }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
import { ResetPasswordPage } from "@/routes/reset-password";

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/reset-password#type=recovery");
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: "test-user" } } } });
  mocks.getUser.mockResolvedValue({ data: { user: { id: "test-user" } }, error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
  mocks.onAuthStateChange.mockImplementation((...args: unknown[]) => {
    const callback = args[0] as (event: string) => void;
    callback("PASSWORD_RECOVERY");
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
});
afterEach(cleanup);
async function fill(newPassword: string, confirm: string) {
  await screen.findByLabelText("New password");
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: newPassword } });
  fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: confirm } });
  fireEvent.click(screen.getByRole("button", { name: "Update password" }));
}
describe("secure password reset", () => {
  it("updates a verified recovery account without requiring the old password", async () => {
    render(<ResetPasswordPage />);
    await fill("new-password-123", "new-password-123");
    await screen.findByRole("status");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "new-password-123" });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("blocks mismatched passwords", async () => {
    render(<ResetPasswordPage />);
    await fill("new-password-123", "different-password");
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("rejects an expired session before any password change", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    render(<ResetPasswordPage />);
    await fill("new-password-123", "new-password-123");
    await screen.findByRole("heading", { name: "Link expired or invalid" });
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("never accepts an expired recovery link", () => {
    window.history.replaceState({}, "", "/reset-password#error=access_denied&type=recovery");
    render(<ResetPasswordPage />);
    expect(mocks.getSession).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("rejects a normal session even when the URL claims recovery", async () => {
    mocks.onAuthStateChange.mockImplementation(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
    render(<ResetPasswordPage />);
    await screen.findByRole("heading", { name: "Link expired or invalid" });
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});