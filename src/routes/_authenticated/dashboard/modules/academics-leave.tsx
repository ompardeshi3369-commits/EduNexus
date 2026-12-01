import { createFileRoute } from "@tanstack/react-router";
import { SectionHub } from "@/components/section-links";
import { pageHead } from "@/lib/page-head";
import { StudentLeave } from "@/components/leave-requests";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/dashboard/modules/academics-leave")({
  head: () => pageHead("Academics & Leave", "EduNexus academic calendar, leave applications and attendance."),
  component: Page,
});

function Page() {
  const me = useMe();
  return <div className="space-y-6"><SectionHub slug="academics-leave" />{me.user && <div className="mx-auto max-w-3xl"><StudentLeave userId={me.user.id} /></div>}</div>;
}
