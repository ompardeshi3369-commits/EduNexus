import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ShieldCheck, Users, Ticket, Plus, Copy, LogOut, ArrowLeft, X } from "lucide-react";
import { getAdminData } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/page-head";
import { Button } from "@/components/ui/button";
import { CampusBackground } from "@/components/campus-background";
import { ThemeToggle } from "@/components/theme-toggle";
import logo from "@/assets/edunexus-logo.png";

const adminQuery = queryOptions({ queryKey: ["admin-staff"], queryFn: () => getAdminData() });
export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Campus administration", "Manage EduNexus faculty, administrators, staff profiles and secure invitations."),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  component: AdminPage,
});
function AdminPage() {
  const { data } = useSuspenseQuery(adminQuery);
  const client = useQueryClient();
  const navigate = Route.useNavigate();
  const [tab, setTab] = useState<"faculty" | "admin" | "invites">("faculty");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"faculty" | "admin">("faculty");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<(typeof data.staff)[number] | null>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["admin-staff"] });
  async function invite(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(""); setCode("");
    const newCode = crypto.randomUUID().replaceAll("-", "");
    const { error } = await supabase.rpc("create_staff_invitation", { target_email: email, target_role: inviteRole, invite_code: newCode });
    if (error) setMessage(error.message); else { setCode(newCode); setMessage("Invitation created"); await refresh(); }
    setBusy(false);
  }
  async function changeRole(id: string, role: "student" | "faculty" | "admin") {
    if (!window.confirm(role === "student" ? "Remove this account’s staff access?" : `Change this account to ${role}?`)) return;
    setBusy(true);
    const { error } = await supabase.rpc("manage_staff_role", { target_user: id, target_role: role });
    setMessage(error?.message ?? "Staff access updated"); await refresh(); setBusy(false); setSelected(null);
  }
  async function signOut() { await client.cancelQueries(); client.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }
  const formatDate = (value: string | null) => value ? new Date(value).toLocaleString() : "Never signed in";
  return <div className="relative min-h-screen bg-background">
    <CampusBackground />
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <Link to="/" className="flex items-center gap-3"><img src={logo} alt="EduNexus" className="h-11 w-11 rounded-lg" /><span className="font-display text-xl font-semibold">EduNexus <span className="block font-sans text-xs text-primary">ADMINISTRATION</span></span></Link>
        <div className="flex items-center gap-3"><ThemeToggle /><Button variant="outline" onClick={signOut}><LogOut /> Sign out</Button></div>
      </header>
      <div className="animate-fade-up py-8"><span className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ShieldCheck className="h-5 w-5" /> Campus control</span><h1 className="font-display text-3xl font-semibold">Administration workspace</h1></div>
      <div className="grid gap-4 border-y border-border py-5 sm:grid-cols-3">
        {[{ label: "Faculty", value: data.staff.filter(s => s.roles.includes("faculty")).length, icon: Users }, { label: "Administrators", value: data.staff.filter(s => s.roles.includes("admin")).length, icon: ShieldCheck }, { label: "Active invitations", value: data.invitations.filter(i => !i.used_at && !i.revoked_at && new Date(i.expires_at) > new Date()).length, icon: Ticket }].map(item => <div key={item.label} className="flex items-center gap-4"><span className="icon-tile flex h-12 w-12 items-center justify-center rounded-lg"><item.icon /></span><div><p className="text-sm text-muted-foreground">{item.label}</p><p className="text-2xl font-semibold">{item.value}</p></div></div>)}
      </div>
      <nav aria-label="Administration sections" className="my-6 flex flex-wrap gap-2">{(["faculty", "admin", "invites"] as const).map(t => <Button key={t} variant={tab === t ? "default" : "ghost"} onClick={() => { setTab(t); setSelected(null); }}>{t === "admin" ? "Administrators" : t === "invites" ? "Invite codes" : "Faculty directory"}</Button>)}</nav>
      {message && <p role="status" className="mb-4 text-sm text-primary">{message}</p>}
      {tab === "invites" ? <>
        <form onSubmit={invite} className="grid items-end gap-4 border-b border-border pb-6 sm:grid-cols-[1fr_180px_auto]">
          <label className="text-sm font-medium">Email<input required type="email" className="auth-input mt-2" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label className="text-sm font-medium">Invite as<select className="auth-input mt-2" value={inviteRole} onChange={e => setInviteRole(e.target.value === "admin" ? "admin" : "faculty")}><option value="faculty">Faculty</option><option value="admin">Admin</option></select></label>
          <Button disabled={busy} type="submit"><Plus /> Create code</Button>
        </form>
        {code && <div className="my-5 flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary/10 p-4"><code className="break-all text-sm">{code}</code><Button variant="outline" size="icon" aria-label="Copy invite code" onClick={async () => { await navigator.clipboard.writeText(code); setMessage("Code copied"); }}><Copy /></Button></div>}
        <div className="mt-5 divide-y divide-border">{data.invitations.map(i => <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="break-all font-medium">{i.email}</p><p className="text-xs text-muted-foreground">{i.role} · Expires {formatDate(i.expires_at)}</p></div><span className="text-sm text-muted-foreground">{i.used_at ? "Used" : i.revoked_at ? "Revoked" : new Date(i.expires_at) < new Date() ? "Expired" : "Pending"}</span>{!i.used_at && !i.revoked_at && <Button disabled={busy} variant="outline" onClick={async () => { setBusy(true); const { error } = await supabase.rpc("revoke_staff_invitation", { invitation_id: i.id }); setMessage(error?.message ?? "Invitation revoked"); await refresh(); setBusy(false); }}>Revoke</Button>}</div>)}</div>
      </> : selected ? <section className="animate-fade-up">
        <Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft /> Back</Button><h2 className="mt-4 font-display text-2xl font-semibold">{selected.full_name || selected.email}</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">{Object.entries({ Email: selected.email, Department: selected.department, Program: selected.program, "Last sign-in": formatDate(selected.lastSignIn), ...((typeof selected.details === "object" && selected.details !== null && !Array.isArray(selected.details)) ? selected.details : {}) }).map(([key,value]) => <div key={key} className="border-b border-border pb-3"><dt className="break-all text-xs text-muted-foreground">{key.replaceAll("_", " ")}</dt><dd className="mt-1 break-words text-sm">{value == null || value === "" ? "Not provided" : typeof value === "object" ? JSON.stringify(value) : String(value)}</dd></div>)}</dl>
      </section> : <section><h2 className="mb-4 font-display text-xl font-semibold">{tab === "faculty" ? "Faculty members" : "Campus administrators"}</h2>
        <div className="divide-y divide-border">{data.staff.filter(s => s.roles.includes(tab)).map(staff => <article key={staff.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="min-w-0"><h3 className="font-semibold">{staff.full_name || "Unnamed member"}{staff.id === data.userId && <span className="ml-2 text-xs text-primary">You</span>}</h3><p className="break-all text-sm text-muted-foreground">{staff.email}</p><p className="mt-1 text-xs text-muted-foreground">{staff.department || "Department not set"} · Last sign-in: {formatDate(staff.lastSignIn)}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setSelected(staff)}>View details</Button><Button disabled={busy} variant="ghost" onClick={() => changeRole(staff.id, tab === "faculty" ? "admin" : "faculty")}>{tab === "faculty" ? "Make admin" : "Make faculty"}</Button><Button disabled={busy} variant="ghost" aria-label={`Remove staff access for ${staff.email}`} onClick={() => changeRole(staff.id,"student")}><X /> Remove access</Button></div></article>)}</div>
        {!data.staff.some(s => s.roles.includes(tab)) && <p className="py-8 text-sm text-muted-foreground">No {tab === "faculty" ? "faculty accounts" : "administrators"} yet.</p>}
      </section>}
    </div>
  </div>;
}