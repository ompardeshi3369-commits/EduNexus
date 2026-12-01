import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { summarize, type AttendanceRecord } from "@/lib/student-attendance";

/** The signed-in student's own lecture records (RLS limits rows to their verified roll number). */
export function useMyAttendance(userId: string | undefined, rollNo: string | null | undefined) {
  return useQuery({
    queryKey: ["my-attendance", userId, rollNo],
    enabled: !!userId && !!rollNo,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_attendance_records")
        .select("session_id, faculty_id, subject, class_title, faculty_name, session_date, slots, present")
        .order("session_date", { ascending: false }).limit(5000);
      if (error) throw new Error("Could not load your attendance.");
      const records = (data ?? []) as AttendanceRecord[];
      return { records, summary: summarize(records) };
    },
  });
}
