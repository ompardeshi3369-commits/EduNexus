import type { ReactNode } from "react";
import { MarkEntry } from "@/components/mark-entry";
import { AttendanceReport } from "@/components/attendance-report";
import { FacultyLeaveReview } from "@/components/leave-requests";
import { NoticeBoard } from "@/components/notices";
import { FacultyFeedbackSummary } from "@/components/lecture-feedback";
import { createFileRoute, Link, Navigate, notFound } from "@tanstack/react-router";
import { ArrowLeft, Inbox } from "lucide-react";
import { FACULTY_MODULES } from "@/lib/faculty-modules";
import { pageHead } from "@/lib/page-head";
import { CampusBackground } from "@/components/campus-background";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { approvedLoginRole } from "@/lib/login-role";
import { Suspense } from "react";
import { FacultyAttendance } from "@/components/faculty-attendance";
import { FacultyAcademics } from "@/components/faculty-academics";
import { FacultyModuleEmblem } from "@/components/faculty-module-emblem";
import { FacultyTimesheet } from "@/components/faculty-timesheet";
import { ResourceLibrary } from "@/components/resource-library";

export const Route = createFileRoute("/_authenticated/faculty_/modules/$slug")({
  loader: ({ params }) => {
    const module = FACULTY_MODULES.find(item => item.slug === params.slug);
    if (!module) throw notFound();
    return { title: module.title, description: module.description };
  },
  head: ({ loaderData }) => pageHead(loaderData ? `Faculty ${loaderData.title}` : "Faculty section unavailable", loaderData?.description || "EduNexus faculty section."),
  component: FacultyModulePage,
});

function FacultyModulePage() {
  const { slug } = Route.useParams();
  const me = useMe();
  if (me.loading) return <p className="p-8 text-muted-foreground">Opening faculty section…</p>;
  const role = approvedLoginRole(me.roles);
  if (role !== "faculty") return <Navigate to={role === "admin" ? "/admin" : role === "student" ? "/dashboard" : "/auth"} replace />;
  const module = FACULTY_MODULES.find(item => item.slug === slug);
  if (!module) return null;
  const view = SECTION_VIEWS[slug];
  return <div className="relative min-h-screen overflow-x-clip bg-background">
    <CampusBackground />
    <main className="relative z-10 mx-auto max-w-6xl px-5 py-8 md:px-8">
      <Button asChild variant="outline"><Link to="/faculty"><ArrowLeft className="h-4 w-4" /> Back to faculty dashboard</Link></Button>
      <header className="mt-8 flex items-center gap-4 border-b border-border pb-7">
        <FacultyModuleEmblem slug={module.slug} icon={module.icon} />
        <div><p className="text-xs font-semibold text-primary">FACULTY WORKSPACE</p><h1 className="mt-2 font-display text-3xl font-semibold">{module.title}</h1><p className="mt-2 text-sm text-muted-foreground">{module.description}</p></div>
      </header>
      {me.user && view ? <section className="mt-8"><Suspense fallback={<p className="py-8 text-muted-foreground">Opening section…</p>}>{view({ id: me.user.id, name: me.profile?.full_name || "Faculty member" })}</Suspense></section> : <section className="animate-fade-up flex min-h-72 flex-col items-center justify-center gap-3 text-center"><Inbox className="h-10 w-10 text-primary/50" /><h2 className="font-display text-xl font-semibold">No records available</h2><p className="max-w-sm text-sm text-muted-foreground">No {module.title.toLowerCase()} records have been added yet.</p></section>}
    </main>
  </div>;
}

const SECTION_VIEWS: Record<string, (u: { id: string; name: string }) => ReactNode> = {
  academics: u => <FacultyAcademics facultyId={u.id} />,
  timesheet: u => <FacultyTimesheet facultyId={u.id} />,
  "resource-sharing": u => <ResourceLibrary userId={u.id} faculty />,
  timetable: u => <FacultyAttendance facultyId={u.id} facultyName={u.name} />,
  marks: u => <MarkEntry facultyId={u.id} />,
  reports: u => <AttendanceReport facultyId={u.id} />,
  leave: () => <FacultyLeaveReview />,
  notices: u => <NoticeBoard userId={u.id} />,
  feedback: () => <FacultyFeedbackSummary />,
};
