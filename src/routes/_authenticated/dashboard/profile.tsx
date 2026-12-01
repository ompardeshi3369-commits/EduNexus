import { useEffect, useState, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Camera, Check, Loader2, Save, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/page-head";
import { useMe, primaryRole, ROLE_LABEL, triggerProfileUpdate } from "@/hooks/use-me";
import { PROFILE_SECTIONS, completion, type ProfileData } from "@/lib/profile-sections";
import { saveProfileToMongo } from "@/lib/mongo-api";
import { compressImage } from "@/lib/image-upload";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  head: () => pageHead("My Profile", "Fill and edit your personal, contact, family, education and other details in EduNexus."),
  component: ProfilePage,
});

const OFFICIAL_ROLL = /^MC2628\d{3}$/;

type Basic = { full_name: string; roll_no: string; department: string; program: string; division: string };

function ProfilePage() {
  const me = useMe();
  const [active, setActive] = useState("basic");
  const [basic, setBasic] = useState<Basic>({ full_name: "", roll_no: "", department: "", program: "", division: "" });
  const [data, setData] = useState<ProfileData>({});
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [lockedRoll, setLockedRoll] = useState(false);

  useEffect(() => {
    if (!me.user) return;
    const uid = me.user.id;
    (async () => {
      const [p, d] = await Promise.all([
        supabase.from("profiles").select("full_name, roll_no, department, program, division").eq("id", uid).maybeSingle(),
        supabase.from("profile_details").select("data").eq("user_id", uid).maybeSingle(),
      ]);
      if (p.data) setLockedRoll(OFFICIAL_ROLL.test(p.data.roll_no ?? "") && !me.roles.includes("admin"));
      if (p.data)
        setBasic({
          full_name: p.data.full_name ?? "",
          roll_no: p.data.roll_no ?? "",
          department: p.data.department ?? "",
          program: p.data.program ?? "",
          division: p.data.division ?? "",
        });
      const profileDetailsData = (d.data?.data as ProfileData) ?? {};
      setData(profileDetailsData);
      setAvatarUrl(
        ((profileDetailsData as Record<string, any>)["avatar_url"] as string | undefined) ||
        me.profile?.avatar_url ||
        (me.user?.user_metadata?.["avatar_url"] as string | undefined) ||
        (me.user?.user_metadata?.["picture"] as string | undefined) ||
        null
      );
      setLoaded(true);
    })();
  }, [me.user, me.roles]);

  if (me.loading || !loaded) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !me.user) return;
    setUploadingAvatar(true);
    setStatus(null);
    try {
      const compressedDataUrl = await compressImage(file, 360, 0.88);
      setAvatarUrl(compressedDataUrl);

      const nextData = { ...data, avatar_url: compressedDataUrl };
      setData(nextData);

      await Promise.all([
        supabase.from("profile_details").upsert({
          user_id: me.user.id,
          data: nextData,
          updated_at: new Date().toISOString(),
        }),
        saveProfileToMongo({
          full_name: basic.full_name,
          roll_no: basic.roll_no || null,
          department: basic.department || null,
          program: basic.program || null,
          division: basic.division || null,
          email: me.user.email ?? null,
          data: nextData,
        }),
      ]);

      triggerProfileUpdate();
      setStatus("Profile photo updated.");
    } catch (err: any) {
      console.error("Avatar upload failed:", err);
      setStatus(err.message || "Failed to upload image. Please try again.");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    if (!me.user || !window.confirm("Remove your profile photo?")) return;
    setUploadingAvatar(true);
    try {
      setAvatarUrl(null);
      const nextData = { ...data };
      delete (nextData as any).avatar_url;
      setData(nextData);

      await Promise.all([
        supabase.from("profile_details").upsert({
          user_id: me.user.id,
          data: nextData,
          updated_at: new Date().toISOString(),
        }),
        saveProfileToMongo({
          full_name: basic.full_name,
          roll_no: basic.roll_no || null,
          department: basic.department || null,
          program: basic.program || null,
          division: basic.division || null,
          email: me.user.email ?? null,
          data: nextData,
        }),
      ]);

      triggerProfileUpdate();
      setStatus("Profile photo removed.");
    } catch (err: any) {
      console.error("Remove avatar failed:", err);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function save() {
    if (!me.user) return;
    setSaving(true);
    setStatus(null);
    const uid = me.user.id;
    const [a, b] = await Promise.all([
      supabase
        .from("profiles")
        .update({
          full_name: basic.full_name,
          roll_no: basic.roll_no || null,
          department: basic.department || null,
          program: basic.program || null,
          division: basic.division || null,
        })
        .eq("id", uid),
      supabase.from("profile_details").upsert({ user_id: uid, data, updated_at: new Date().toISOString() }),
    ]);

    // Automatically sync updated profile directly to MongoDB Atlas
    await saveProfileToMongo({
      full_name: basic.full_name,
      roll_no: basic.roll_no || null,
      department: basic.department || null,
      program: basic.program || null,
      division: basic.division || null,
      email: me.user?.email ?? null,
      data,
    });

    setSaving(false);
    const err = a.error || b.error;
    const msg = err?.message ?? "";
    setStatus(!err ? "Saved" : msg.includes("ROLL_LOCKED") ? "Your roll number is locked. Ask your faculty to change it."
      : msg.includes("ROLL_INVALID") ? "That roll number is not on the official MCA-I list (e.g. MC2628045)."
      : msg.includes("roll_no_unique") ? "That roll number is already linked to another account. Ask your faculty for help."
      : "Could not save. Please try again.");
    if (!a.error && OFFICIAL_ROLL.test(basic.roll_no.trim().toUpperCase())) setLockedRoll(true);
  }

  const section = PROFILE_SECTIONS.find((s) => s.key === active);
  const pct = completion(data);
  const tabs = [{ key: "basic", label: "Academic Info" }, ...PROFILE_SECTIONS.map((s) => ({ key: s.key, label: s.label }))];
  const displayName = basic.full_name || me.user?.email || "Student";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="glass-strong animate-fade-up flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">Manage your identity, photo and records for the college portal.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-40">
            <div className="mb-1 flex justify-between text-xs font-semibold"><span>Completed</span><span>{pct}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary-glow transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60 shadow-sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
        </div>
      </div>

      {status && (
        <p className={cn("flex items-center gap-2 text-sm font-medium", status.includes("photo") || status === "Saved" ? "text-primary" : "text-destructive")}>
          {(status.includes("photo") || status === "Saved") && <Check className="h-4 w-4" />} {status}
        </p>
      )}

      {/* Profile Photo & Quick Identity Card */}
      <div className="apple-glass animate-fade-up rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-6">
          <div className="relative group">
            <UserAvatar
              avatarUrl={avatarUrl}
              initials={initials}
              size="2xl"
              editable
              onEditClick={() => fileInputRef.current?.click()}
              className="ring-4 ring-primary/20 shadow-xl"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition cursor-pointer"
              title="Change profile photo"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarUpload}
            />
          </div>

          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-bold tracking-tight">{displayName}</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {ROLE_LABEL[primaryRole(me.roles)]}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Add your official portrait or photo. It will appear on your top navigation bar, identity badge, and student portal.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl text-xs font-semibold"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                )}
                {avatarUrl ? "Change photo" : "Upload photo"}
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleRemoveAvatar}
                  disabled={uploadingAvatar}
                  className="rounded-xl text-xs text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Remove photo
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav className="glass-strong flex gap-1 overflow-x-auto rounded-3xl p-2 lg:flex-col">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActive(t.key)}
              className={cn(
                "shrink-0 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition",
                active === t.key ? "nav-item-active" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div key={active} className="glass-strong animate-fade-up rounded-3xl p-6">
          <h2 className="mb-5 font-display text-lg font-semibold">{tabs.find((t) => t.key === active)?.label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {active === "basic" ? (
              <>
                <Input label="Full name" value={basic.full_name} onChange={(v) => setBasic({ ...basic, full_name: v })} />
                {lockedRoll ? <ReadOnly label="Roll no. (locked · linked to attendance)" value={basic.roll_no} />
                  : <Input label="Roll no. (e.g. MC2628045) · locks after saving" value={basic.roll_no} onChange={(v) => setBasic({ ...basic, roll_no: v.toUpperCase() })} />}
                <Input label="Degree program" placeholder="e.g. Master of Computer Application" value={basic.program} onChange={(v) => setBasic({ ...basic, program: v })} />
                <Input label="Department" value={basic.department} onChange={(v) => setBasic({ ...basic, department: v })} />
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-muted-foreground">Division (optional)</span>
                  <select value={basic.division} onChange={(e) => setBasic({ ...basic, division: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background/60 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring">
                    <option value="">Not set</option>
                    {["A", "B", "C", "D"].map((d) => <option key={d} value={d}>Division {d}</option>)}
                  </select>
                </label>
                <ReadOnly label="Official email" value={me.user?.email ?? ""} />
                <ReadOnly label="Role" value={ROLE_LABEL[primaryRole(me.roles)]} />
              </>
            ) : (
              section?.fields.map((f) => {
                const sectionData = (typeof data[section.key] === "object" && data[section.key] !== null ? data[section.key] : {}) as Record<string, string>;
                const value = sectionData[f.key] ?? "";
                const set = (v: string) => setData({ ...data, [section.key]: { ...sectionData, [f.key]: v } });
                if (f.type === "select")
                  return (
                    <label key={f.key} className="block">
                      <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{f.label}</span>
                      <select value={value} onChange={(e) => set(e.target.value)} className="auth-input">
                        <option value="">Select…</option>
                        {f.options?.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    </label>
                  );
                if (f.type === "textarea")
                  return (
                    <label key={f.key} className="block sm:col-span-2 xl:col-span-3">
                      <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{f.label}</span>
                      <textarea value={value} onChange={(e) => set(e.target.value)} rows={3} className="auth-input" />
                    </label>
                  );
                return <Input key={f.key} label={f.label} type={f.type ?? "text"} value={value} onChange={set} />;
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string | undefined;
  type?: string | undefined;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted-foreground">{label}</span>
      <input type={type} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="auth-input" />
    </label>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted-foreground">{label}</span>
      <input readOnly value={value} className="auth-input cursor-not-allowed opacity-70" />
    </label>
  );
}
