import { createFileRoute } from "@tanstack/react-router";
import { SectionHub } from "@/components/section-links";
import { pageHead } from "@/lib/page-head";
import { StudentFeedback } from "@/components/lecture-feedback";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/dashboard/modules/feedback")({
  head: () => pageHead("Feedback", "EduNexus course exit survey, course and institute feedback."),
  component: Page,
});

function Page() {
  const me = useMe();
  return <div className="space-y-6"><SectionHub slug="feedback" />{me.user && <div className="mx-auto max-w-3xl"><StudentFeedback userId={me.user.id} /></div>}</div>;
}
