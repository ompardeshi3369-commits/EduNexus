import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAdminData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !allowed) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profiles, roles, details, invitations] = await Promise.all([
      context.supabase.from("profiles").select("*"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
      context.supabase.from("profile_details").select("user_id,data"),
      context.supabase.from("staff_invitations").select("id,email,role,expires_at,used_at,revoked_at,created_at").order("created_at", { ascending: false }),
    ]);
    const staff = await Promise.all((profiles.data ?? []).filter(p => roles.data?.some(r => r.user_id === p.id && r.role !== "student")).map(async p => {
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(p.id);
        return { ...p, roles: (roles.data ?? []).filter(r => r.user_id === p.id).map(r => r.role), lastSignIn: data?.user?.last_sign_in_at ?? null, details: details.data?.find(d => d.user_id === p.id)?.data ?? {} };
      } catch {
        return { ...p, roles: (roles.data ?? []).filter(r => r.user_id === p.id).map(r => r.role), lastSignIn: null, details: details.data?.find(d => d.user_id === p.id)?.data ?? {} };
      }
    }));
    return { staff, invitations: invitations.data ?? [], userId: context.userId };
  });