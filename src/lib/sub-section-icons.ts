import {
  BadgeCheck, CalendarDays, ClipboardCheck, ClipboardList, FileBadge, FileCheck2, FileSpreadsheet,
  GraduationCap, Home, Megaphone, MessagesSquare, Receipt, RefreshCcw, ScrollText, Ticket,
  Trophy, UserCheck, Wallet, CalendarMinus, type LucideIcon,
} from "lucide-react";

/** Icon shown inside the liquid crest for each sub-section card, keyed by its label. */
export const SUB_SECTION_ICONS: Record<string, LucideIcon> = {
  "Academics Calendar": CalendarDays,
  "Apply Leave": CalendarMinus,
  "My Attendance": UserCheck,
  "Fees Receipts": Receipt,
  "Pay Fees": Wallet,
  "Apply for Re-Valuation": RefreshCcw,
  "Conversion Certificate": FileCheck2,
  "Degree Certificate": GraduationCap,
  "Exam Form": ClipboardList,
  "Grade Card/Marksheet": FileSpreadsheet,
  "Hall Ticket": Ticket,
  "Passing Certificate": BadgeCheck,
  "Rank Certificate": Trophy,
  Transcript: ScrollText,
  "Course Exit Survey": ClipboardCheck,
  "Course Feedback": MessagesSquare,
  "Institute Feedback": Megaphone,
  "Hostel Form": Home,
  "Hostel Receipt": FileBadge,
};


