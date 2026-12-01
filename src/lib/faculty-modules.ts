import { BookOpen, LibraryBig, MessagesSquare, CalendarClock, ClipboardList, PenLine, CalendarCheck, AlertTriangle, Megaphone } from "lucide-react";

/** Display order on the faculty dashboard: daily teaching first, then logs, sharing and feedback. */
export const FACULTY_MODULES = [
  { slug: "academics", title: "Academics", icon: BookOpen, description: "Lectures, course plans and today's teaching notes" },
  { slug: "timetable", title: "TimeTable", icon: CalendarClock, description: "Weekly lectures and class attendance" },
  { slug: "timesheet", title: "Timesheet", icon: ClipboardList, description: "Lecture plans, teaching methods and course outcomes" },
  { slug: "resource-sharing", title: "Resource Sharing", icon: LibraryBig, description: "Notes, PPTs and study material" },
  { slug: "marks", title: "Mark Entry", icon: PenLine, description: "Enter test marks for a whole division" },
  { slug: "reports", title: "Attendance Reports", icon: AlertTriangle, description: "Students below 75% in each division" },
  { slug: "leave", title: "Leave Requests", icon: CalendarCheck, description: "Approve or reject student leave" },
  { slug: "notices", title: "Notices", icon: Megaphone, description: "Post notices to students" },
  { slug: "feedback", title: "Feedback", icon: MessagesSquare, description: "Anonymous student ratings of your lectures" },
] as const;
