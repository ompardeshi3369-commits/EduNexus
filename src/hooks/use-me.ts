import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type Role = "student" | "faculty" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  roll_no: string | null;
  department: string | null;
  program: string | null;
  division: string | null;
  avatar_url?: string | null | undefined;
};

type MeState = {
  loading: boolean;
  user: User | null;
  profile: Profile | null;
  roles: Role[];
};

export const PROFILE_UPDATED_EVENT = "edunexus:profile-updated";

/** Dispatches a global event so all components immediately reload avatar and profile data */
export function triggerProfileUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
  }
}

/** Reads the signed-in user, their profile row and roles (RLS-scoped). */
export function useMe(): MeState {
  const [state, setState] = useState<MeState>({
    loading: true,
    user: null,
    profile: null,
    roles: [],
  });

  const loadData = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) {
        setState({ loading: false, user: null, profile: null, roles: [] });
        return;
      }
      const [profileRes, detailsRes, rolesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, roll_no, department, program, division")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("profile_details").select("data").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);

      const roles = (rolesRes.data ?? []).map((row) => row.role as Role);
      const detailsData = (detailsRes.data?.data as Record<string, any>) ?? {};

      // Prefer user uploaded custom avatar, then Google photo, or null
      const avatarUrl =
        (detailsData["avatar_url"] as string | undefined) ||
        (user.user_metadata?.["avatar_url"] as string | undefined) ||
        (user.user_metadata?.["picture"] as string | undefined) ||
        null;

      const profile: Profile | null = profileRes.data
        ? {
            ...(profileRes.data as Profile),
            avatar_url: avatarUrl,
          }
        : null;

      setState({
        loading: false,
        user,
        profile,
        roles,
      });
    } catch {
      setState({ loading: false, user: null, profile: null, roles: [] });
    }
  }, []);

  useEffect(() => {
    void loadData();

    const handler = () => {
      void loadData();
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handler);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handler);
    };
  }, [loadData]);

  return state;
}

export function primaryRole(roles: Role[]): Role {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("faculty")) return "faculty";
  return "student";
}

export const ROLE_LABEL: Record<Role, string> = {
  student: "Student",
  faculty: "Faculty",
  admin: "Admin",
};
