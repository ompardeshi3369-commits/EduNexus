import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { CampusBackground } from "@/components/campus-background";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/page-head";
import { readRecoveryLink } from "@/lib/recovery-link";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset password", "Choose a new password for your EduNexus student or faculty account."),
  component: ResetPasswordPage,
});

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const link = readRecoveryLink(window.location.hash, window.location.search);
    if (link === "invalid") { setState("invalid"); return; }
    let recoveryEvent = false;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") { recoveryEvent = true; setState("ready"); }
    });
    if (link === "recovery") {
      supabase.auth.getSession().then(({ data: s }) => setState(s.session && recoveryEvent ? "ready" : "invalid"));
    } else {
      const timer = window.setTimeout(() => setState((v) => (v === "checking" ? "invalid" : v)), 2500);
      return () => { window.clearTimeout(timer); data.subscription.unsubscribe(); };
    }
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true); setError(null);
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) { setState("invalid"); return; }
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) { setError(err.message); return; }
      setState("done");
    } catch {
      setError("Could not update your password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-clip bg-background px-4">
      <CampusBackground />
      <div className="glass-strong auth-card-enter relative z-10 w-full max-w-md rounded-3xl p-7 md:p-8">
        <span className="icon-tile auth-icon-float flex h-14 w-14 items-center justify-center rounded-2xl">
          {state === "done" ? <CheckCircle2 className="h-7 w-7" /> : <KeyRound className="h-7 w-7" />}
        </span>
        {state === "checking" && <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Checking your reset link…</p>}
        {state === "invalid" && (
          <div className="auth-stagger">
            <h1 className="mt-5 font-display text-2xl font-semibold">Link expired or invalid</h1>
            <p className="mt-2 text-sm text-muted-foreground">Request a new reset email from the login page.</p>
            <Link to="/auth" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to login</Link>
          </div>
        )}
        {state === "done" && <div className="auth-stagger"><h1 className="mt-5 font-display text-2xl font-semibold" role="status">Password updated</h1><Button onClick={() => navigate({ to: "/dashboard", replace: true })} className="mt-6 w-full rounded-full">Continue to campus</Button></div>}
        {state === "ready" && (
          <form onSubmit={submit} className="auth-stagger mt-5 space-y-4">
            <h1 className="font-display text-2xl font-semibold">Set a new password</h1>
            {[{ label: "New password", value: password, set: setPassword }, { label: "Confirm password", value: confirm, set: setConfirm }].map((f) => (
              <label key={f.label} className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{f.label}</span>
                <div className="relative">
                  <input required minLength={6} type={show ? "text" : "password"} value={f.value} onChange={(e) => f.set(e.target.value)} className="auth-input pr-11" autoComplete="new-password" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </label>
            ))}
            {error && <p className="animate-pop-in rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="auth-submit h-auto flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-glow px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Update password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}