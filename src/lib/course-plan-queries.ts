import { supabase } from "@/integrations/supabase/client";
import type { Course } from "@/lib/course-plan";
import type { TimesheetSession } from "@/lib/timesheet";

export const academicsQuery = (facultyId: string) => ({
  queryKey: ["faculty-academics", facultyId],
  queryFn: async () => {
    try {
      const [courses, sessions] = await Promise.all([
        supabase.from("faculty_courses").select("*").eq("faculty_id", facultyId).order("created_at"),
        supabase.from("course_plan_sessions").select("*").eq("faculty_id", facultyId).order("plan_date"),
      ]);
      return {
        courses: (courses.data ?? []) as Course[],
        sessions: (sessions.data ?? []) as TimesheetSession[],
      };
    } catch {
      return { courses: [] as Course[], sessions: [] as TimesheetSession[] };
    }
  },
});