import { createFileRoute } from "@tanstack/react-router";
import { SectionHub } from "@/components/section-links";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/hostel")({
  head: () => pageHead("Hostel", "EduNexus hostel form and hostel receipts."),
  component: () => <SectionHub slug="hostel" />,
});
