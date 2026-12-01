import type { LucideIcon } from "lucide-react";
import type { LinkProps } from "@tanstack/react-router";
import {
  Award,
  BedDouble,
  BookOpen,
  Briefcase,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FolderKanban,
  GraduationCap,
  LifeBuoy,
  MessagesSquare,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";

import academics_leaveIcon from "@/assets/module-icons/graduation-cap.png";
import accountsIcon from "@/assets/module-icons/wallet.png";
import assignmentIcon from "@/assets/module-icons/clipboard.png";
import careerIcon from "@/assets/module-icons/briefcase.png";
import certificateIcon from "@/assets/module-icons/certificate.png";
import examinationIcon from "@/assets/module-icons/exam.png";
import feedbackIcon from "@/assets/module-icons/chat.png";
import grievanceIcon from "@/assets/module-icons/lifebuoy.png";
import hostelIcon from "@/assets/module-icons/bed.png";
import my_time_tableIcon from "@/assets/module-icons/calendar.png";
import attendanceIcon from "@/assets/module-icons/attendance.png";
import ptgIcon from "@/assets/module-icons/group.png";
import project_monitoringIcon from "@/assets/module-icons/project-folder.png";
import subject_registrationIcon from "@/assets/module-icons/book.png";

export type ModuleStatus = "live" | "soon";

export type CampusModule = {
  slug: string;
  title: string;
  sub: string;
  icon: LucideIcon;
  /** Colorful 3D picture shown on cards and section headers. */
  image: string;
  gradient: string;
  status: ModuleStatus;
  destination?: LinkProps["to"];
  description: string;
  /** Sub-pages shown as cards inside the section. */
  links?: string[];
};

/**
 * Student portal module grid — mirrors the reference campus-ERP layout.
 * `live` modules have real pages; `soon` ones unlock in later build stages.
 */
export const CAMPUS_MODULES: CampusModule[] = [
  {
    slug: "resource-sharing",
    destination: "/dashboard/modules/resource-sharing",
    image: subject_registrationIcon,
    title: "Resource Sharing",
    sub: "Notes, slides & study files",
    icon: BookOpen,
    gradient: "grad-3",
    status: "live",
    description: "Study materials shared by your faculty for your division.",
  },
  {
    slug: "academics-leave",
    destination: "/dashboard/modules/academics-leave",
    image: academics_leaveIcon,
    title: "Academics & Leave",
    sub: "Leave requests & records",
    icon: GraduationCap,
    gradient: "grad-1",
    status: "live",
    description: "Apply for student leave, track approvals and view your academic records.",
    links: ["Academics Calendar", "Apply Leave", "My Attendance"],
  },
  {
    slug: "accounts",
    destination: "/dashboard/modules/accounts",
    image: accountsIcon,
    title: "Accounts",
    sub: "Fees & payments",
    icon: Wallet,
    gradient: "grad-2",
    status: "live",
    description: "Fee structure, dues, payment history and receipts.",
    links: ["Fees Receipts", "Pay Fees"],
  },
  {
    slug: "assignment",
    destination: "/dashboard/modules/assignment",
    image: assignmentIcon,
    title: "Assignment",
    sub: "Submit & track work",
    icon: ClipboardList,
    gradient: "grad-3",
    status: "live",
    description: "Assignments from faculty, submissions, deadlines and feedback.",
  },
  {
    slug: "career",
    image: careerIcon,
    title: "Career",
    sub: "Placements & jobs",
    icon: Briefcase,
    gradient: "grad-4",
    status: "soon",
    description: "Placement drives, job postings and interview schedules.",
  },
  {
    slug: "certificate",
    destination: "/dashboard/modules/certificate",
    image: certificateIcon,
    title: "Certificate",
    sub: "Bonafide & documents",
    icon: Award,
    gradient: "grad-5",
    status: "live",
    description: "Request bonafide, transfer and merit certificates online.",
  },
  {
    slug: "examination",
    destination: "/dashboard/modules/examination",
    image: examinationIcon,
    title: "Examination",
    sub: "Exams & results",
    icon: ClipboardCheck,
    gradient: "grad-6",
    status: "live",
    description: "Exam schedules, hall tickets, internal marks and results.",
    links: ["Apply for Re-Valuation", "Conversion Certificate", "Degree Certificate", "Exam Form", "Grade Card/Marksheet", "Hall Ticket", "Passing Certificate", "Rank Certificate", "Transcript"],
  },
  {
    slug: "feedback",
    destination: "/dashboard/modules/feedback",
    image: feedbackIcon,
    title: "Feedback",
    sub: "Share your voice",
    icon: MessagesSquare,
    gradient: "grad-1",
    status: "live",
    description: "Course feedback, teaching reviews and suggestions.",
    links: ["Course Exit Survey", "Course Feedback", "Institute Feedback"],
  },
  {
    slug: "grievance",
    image: grievanceIcon,
    title: "Grievance",
    sub: "Raise & resolve issues",
    icon: LifeBuoy,
    gradient: "grad-2",
    status: "soon",
    description: "Raise grievances and follow their resolution status.",
  },
  {
    slug: "hostel",
    destination: "/dashboard/modules/hostel",
    image: hostelIcon,
    title: "Hostel",
    sub: "Rooms & mess",
    icon: BedDouble,
    gradient: "grad-3",
    status: "live",
    description: "Hostel allotment, room details and mess information.",
    links: ["Hostel Form", "Hostel Receipt"],
  },
  {
    slug: "my-time-table",
    destination: "/dashboard/modules/my-time-table",
    image: my_time_tableIcon,
    title: "My Time Table",
    sub: "Weekly class schedule",
    icon: CalendarDays,
    gradient: "grad-4",
    status: "live",
    description: "Your weekly class schedule with subject, faculty, timing and room.",
  },
  {
    slug: "attendance",
    destination: "/dashboard/modules/attendance",
    image: attendanceIcon,
    title: "Attendance",
    sub: "Track your progress",
    icon: UserCheck,
    gradient: "grad-5",
    status: "live",
    description: "Subject-wise attendance with the 75% requirement highlighted.",
  },
  {
    slug: "ptg",
    image: ptgIcon,
    title: "PTG",
    sub: "Parent-teacher connect",
    icon: Users,
    gradient: "grad-6",
    status: "soon",
    description: "Parent–teacher guardian meetings, notes and progress reports.",
  },
  {
    slug: "project-monitoring",
    image: project_monitoringIcon,
    title: "Project Monitoring",
    sub: "Guides & milestones",
    icon: FolderKanban,
    gradient: "grad-1",
    status: "soon",
    description: "Project milestones, guide reviews and submission tracking.",
  },
  {
    slug: "subject-registration",
    image: subject_registrationIcon,
    title: "Subject Registration",
    sub: "Enroll for semester",
    icon: BookOpen,
    gradient: "grad-2",
    status: "soon",
    description: "Register elective subjects and view your enrolled courses.",
  },
];

export function getModule(slug: string): CampusModule | undefined {
  return CAMPUS_MODULES.find((m) => m.slug === slug);
}
