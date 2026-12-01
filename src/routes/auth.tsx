import { CampusBackground } from "@/components/campus-background";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowLeft,
  Bell,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  MailCheck,
  Shield,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/edunexus-logo.png";
import campusHero from "@/assets/auth-campus.jpg";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";
import { matchesLoginRole } from "@/lib/login-role";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Sign in", "Sign in to the EduNexus student and faculty campus portal, or securely recover your account password."),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "recovery";
type Role = "student" | "faculty" | "admin";

const ROLE_OPTIONS: { value: Role; label: string; icon: typeof GraduationCap; hint: string }[] = [
  { value: "student", label: "Student", icon: GraduationCap, hint: "Classes, attendance, assignments" },
  { value: "faculty", label: "Faculty", icon: Users, hint: "Teach, review & guide" },
  { value: "admin", label: "Admin", icon: Shield, hint: "Manage the campus" },
];

export function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("signin");
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [staffCode, setStaffCode] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [department, setDepartment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signedUp, setSignedUp] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  function changeMode(next: Mode) {
    setMode(next);
    setError(null);
    setResetSent(false);
    setAccountCreated(false);
  }

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const oauthError =
      searchParams.get("error_description") ||
      hashParams.get("error_description") ||
      searchParams.get("error") ||
      hashParams.get("error");
    if (oauthError) {
      setError(oauthError);
    }

    async function redirectByRole(userId: string) {
      const { data: rows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);
      const roles = (rows ?? []).map((r) => r.role);
      if (roles.includes("admin")) {
        await navigate({ to: "/admin", replace: true });
      } else if (roles.includes("faculty")) {
        await navigate({ to: "/faculty", replace: true });
      } else {
        await navigate({ to: "/dashboard", replace: true });
      }
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        void redirectByRole(data.user.id);
      } else {
        setChecking(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        void redirectByRole(session.user.id);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  async function handleRecovery(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) { setError(err.message); return; }
      setResetSent(true);
    } catch {
      setError("Could not send the reset email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    if (!data.user) { setError("Could not verify your account. Please try again."); setBusy(false); return; }
    const { data: rows, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    const roles = (rows ?? []).map(row => row.role);
    if (roleError || !matchesLoginRole(role, roles)) {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      setError("Unable to sign in. Please check your login details and try again.");
      setBusy(false);
      return;
    }
    await navigate({ to: role === "admin" ? "/admin" : role === "faculty" ? "/faculty" : "/dashboard", replace: true });
  }

  async function handleSignUp(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setAccountCreated(false);
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName,
          role,
          staff_code: staffCode || undefined,
          roll_no: rollNo || undefined,
          department: department || undefined,
        },
      },
    });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    if (data.session) {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) {
        setError("Your account was created, but we couldn’t return you to sign in. Please try again.");
        setBusy(false);
        return;
      }
      setPassword("");
      setShowPassword(false);
      setStaffCode("");
      setSignedUp(false);
      setMode("signin");
      setAccountCreated(true);
      setBusy(false);
      await navigate({ to: "/auth", replace: true });
      return;
    }
    setSignedUp(true);
    setBusy(false);
  }

  async function handleGoogleSignIn() {
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (err) {
        console.error("Google sign in error:", err);
        setError(err.message);
        setBusy(false);
      }
    } catch (e) {
      console.error("OAuth exception:", e);
      setError("Could not initialize Google sign-in. Check your connection.");
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (signedUp) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
        <CampusBackground />
        <div className="glass-strong animate-pop-in relative z-10 max-w-md rounded-3xl p-8 text-center">
          <span className="icon-tile mx-auto flex h-16 w-16 items-center justify-center rounded-2xl">
            <MailCheck className="h-8 w-8" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold">Check your email</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            We sent a confirmation link to <span className="font-semibold text-foreground">{email}</span>.
            Click the link to activate your account, then sign in here.
          </p>
          <button
            onClick={() => {
              setSignedUp(false);
              setMode("signin");
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
          >
            Back to sign in <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background">
      <CampusBackground />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1300px] items-center gap-10 px-4 py-8 lg:grid-cols-[1.05fr_1fr] lg:px-8">
        {/* Brand panel */}
        <div className="auth-brand-enter hidden lg:block">
          <Link to="/" className="mb-10 inline-flex items-center gap-3">
            <img src={logo} alt="EduNexus logo" className="h-12 w-12 rounded-xl" width={48} height={48} />
            <span className="leading-tight">
              <span className="block font-display text-2xl font-semibold">EduNexus</span>
              <span className="block text-[10px] tracking-[0.35em] text-muted-foreground">LEARN · GROW · CONNECT</span>
            </span>
          </Link>
          <h1 className="font-display text-5xl font-semibold leading-[1.08]">
            Your campus,
            <br />
            <span className="text-headline-gradient">one nexus away.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Sign in to reach your timetable, attendance, assignments and everything
            happening on campus — built for students, faculty and administrators.
          </p>
          <div className="hero-panel relative mt-8 aspect-[16/9] max-w-lg">
            <img
              src={campusHero}
              alt="College campus at dusk"
              className="h-full w-full object-cover"
              width={1200}
              height={675}
            />
          </div>
          <div className="mt-6 flex gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /> 25+ academic modules</span>
            <span className="flex items-center gap-2"><Bell className="h-4 w-4 text-primary" /> Real-time notices</span>
            <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Role-based dashboards</span>
          </div>
        </div>

        {/* Auth card */}
        <div className="auth-card-enter mx-auto w-full max-w-md">
          <div className="glass-strong rounded-3xl p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <img src={logo} alt="" className="h-10 w-10 rounded-xl" width={40} height={40} />
              <span className="font-display text-lg font-semibold">EduNexus</span>
            </div>

            {/* Tabs */}
            {mode !== "recovery" && <div className="relative mb-6 grid grid-cols-2 rounded-full border border-border bg-muted/60 p-1 text-sm font-semibold">
              <span
                aria-hidden
                className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-primary shadow transition-transform duration-300"
                style={{ transform: mode === "signin" ? "translateX(0)" : "translateX(calc(100% + 8px))" }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => changeMode("signin")}
                className={`relative z-10 rounded-full py-2 transition-colors ${mode === "signin" ? "text-primary-foreground" : "text-muted-foreground"}`}
              >
                Sign in
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => changeMode("signup")}
                className={`relative z-10 rounded-full py-2 transition-colors ${mode === "signup" ? "text-primary-foreground" : "text-muted-foreground"}`}
              >
                Create account
              </button>
            </div>}

            {mode === "signin" && (
              <div className="auth-mode-enter mb-6">
                <div role="group" aria-label="Sign-in type" className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant="outline"
                      aria-pressed={role === option.value}
                      disabled={busy}
                      onClick={() => { setRole(option.value); setError(null); }}
                      className={`auth-role h-auto flex-col gap-2 rounded-lg py-4 ${role === option.value ? "border-primary bg-primary/10 text-primary" : "border-border bg-background/60 text-muted-foreground"}`}
                    >
                      <option.icon className="h-6 w-6" />
                      {option.label} login
                    </Button>
                  ))}
                </div>
                <h2 className="mt-5 font-display text-2xl font-semibold">{role === "faculty" ? "Faculty" : role === "admin" ? "Admin" : "Student"} sign in</h2>
              </div>
            )}

            {mode === "recovery" && <div className="auth-mode-enter mb-6">
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => changeMode("signin")} className="mb-4 -ml-2 text-muted-foreground"><ArrowLeft /> Back to sign in</Button>
              <span className="icon-tile auth-icon-float mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"><MailCheck className="h-7 w-7" /></span>
              <h1 className="font-display text-2xl font-semibold">{resetSent ? "Check your email" : "Forgot your password?"}</h1>
              <p role={resetSent ? "status" : undefined} className="mt-2 text-sm leading-relaxed text-muted-foreground">{resetSent ? "If an account exists for this email, you’ll receive a password reset link. Check your spam folder too." : "Enter your account email to receive a secure password reset link."}</p>
            </div>}

            {!resetSent && <form key={mode} onSubmit={mode === "signin" ? handleSignIn : mode === "recovery" ? handleRecovery : handleSignUp} className="auth-stagger space-y-4">
              {mode === "signup" && (
                <>
                  <Field label="Full name">
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="auth-input"
                    />
                  </Field>

                  {/* Role picker */}
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-muted-foreground">I am a…</span>
                    <div className="grid grid-cols-3 gap-2">
                      {ROLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRole(opt.value)}
                          className={`group rounded-2xl border p-3 text-center transition-all duration-200 hover:-translate-y-0.5 ${
                            role === opt.value
                              ? "border-primary/60 bg-primary/10 shadow-[0_0_24px_-8px_var(--ring)]"
                              : "border-border bg-background/60"
                          }`}
                        >
                          <opt.icon
                            className={`mx-auto h-6 w-6 transition-transform duration-200 group-hover:scale-110 ${role === opt.value ? "text-primary" : "text-muted-foreground"}`}
                          />
                          <span className={`mt-1.5 block text-xs font-semibold ${role === opt.value ? "text-primary" : ""}`}>
                            {opt.label}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                      {ROLE_OPTIONS.find((o) => o.value === role)?.hint}
                    </p>
                  </div>

                  {role !== "student" && (
                    <div className="animate-fade-up">
                      <Field label={`${role === "faculty" ? "Faculty" : "Admin"} invite code`}>
                        <input
                          required
                          value={staffCode}
                          onChange={(e) => setStaffCode(e.target.value)}
                          placeholder="Ask your admin for the code"
                          className="auth-input"
                        />
                      </Field>
                    </div>
                  )}

                  {role === "student" && (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Roll no.">
                        <input value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="Optional" className="auth-input" />
                      </Field>
                      <Field label="Department">
                        <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Optional" className="auth-input" />
                      </Field>
                    </div>
                  )}
                </>
              )}

              <Field label="Email">
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="auth-input"
                  autoComplete="email"
                />
              </Field>
              {mode !== "recovery" && <Field label="Password">
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                    className="auth-input pr-11"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowPassword((v) => !v);
                    }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-primary"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>}

              {mode === "signin" && <div className="flex justify-end"><Button type="button" variant="link" size="sm" disabled={busy} onClick={() => changeMode("recovery")} className="h-auto px-0 py-0">Forgot password?</Button></div>}

              {accountCreated && mode === "signin" && <p role="status" className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary">Account created. Sign in with your email and password.</p>}

              {error && (
                <p className="animate-pop-in rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={busy}
                className="auth-submit group h-auto flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-glow px-5 py-3 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {mode === "recovery" ? "Send reset link" : mode === "signin" ? `Sign in as ${role === "faculty" ? "faculty" : role === "admin" ? "admin" : "student"}` : "Create my account"}
                {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
              </Button>
            </form>}

            {/* Divider and Google Sign-In */}
            {mode !== "recovery" && (
              <>
                <div className="my-5 flex items-center gap-3 text-[10px] font-semibold tracking-[0.25em] text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> OR CONTINUE WITH <span className="h-px flex-1 bg-border" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-3 rounded-full border border-border bg-background/80 py-3 px-5 text-sm font-semibold shadow-xs transition hover:border-primary/50 hover:bg-muted/40 hover:text-primary disabled:opacity-60 cursor-pointer"
                >
                  <GoogleMark />
                  <span>Continue with Google</span>
                </button>
              </>
            )}

            <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
              By continuing you agree to use EduNexus as a campus platform.
              <br />
              New here? <Link to="/" className="font-semibold text-primary hover:underline">Explore the landing page</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.3 3.8l3.6 2.8c2.1-2 3.7-4.9 3.7-8.5z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.6-2.8c-1 .7-2.4 1.2-4.3 1.2-3.3 0-6.1-2.2-7.1-5.2l-3.7 2.9C2.9 21.3 7.1 24 12 24z" />
      <path fill="#FBBC05" d="M4.9 14.3c-.3-.8-.4-1.5-.4-2.3s.1-1.5.4-2.3L1.2 6.8C.4 8.4 0 10.2 0 12s.4 3.6 1.2 5.2l3.7-2.9z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.5 1.8L20 3.2C17.9 1.2 15.2 0 12 0 7.1 0 2.9 2.7 1.2 6.8l3.7 2.9C5.9 6.9 8.7 4.8 12 4.8z" />
    </svg>
  );
}

