import { supabase } from "@/integrations/supabase/client";

function resolveMongoApiBase(): string | null {
  const configured = import.meta.env["VITE_BACKEND_URL"]?.trim().replace(/\/+$/, "");
  if (configured) return `${configured}/api/v1/mongo`;
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
  ) {
    return "http://localhost:8000/api/v1/mongo";
  }
  return null;
}

async function sendMongoSync(
  path: string,
  method: "PUT" | "POST",
  payload: unknown,
  label: string,
) {
  const base = resolveMongoApiBase();
  if (!base) return null;

  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;

    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.warn(`MongoDB ${label} sync status:`, res.status);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`MongoDB ${label} sync failed:`, err);
    return null;
  }
}

export async function saveProfileToMongo(payload: {
  full_name?: string;
  roll_no?: string | null;
  department?: string | null;
  program?: string | null;
  division?: string | null;
  email?: string | null;
  data?: Record<string, unknown>;
}) {
  return sendMongoSync("/profile", "PUT", payload, "profile");
}

export async function saveAttendanceToMongo(payload: {
  subject: string;
  class_title: string;
  session_date: string;
  slots: string[];
  roster: Array<{
    student_id: string;
    roll_no: string;
    name: string;
    present: boolean;
  }>;
}) {
  return sendMongoSync("/attendance/sessions", "POST", payload, "attendance");
}

export async function saveMarksToMongo(payload: {
  division: string;
  subject: string;
  test_name: string;
  max_marks: number;
  marks: Array<{
    roll_no: string;
    student_name: string;
    marks: number | null;
  }>;
}) {
  return sendMongoSync("/marks", "POST", payload, "marks");
}


