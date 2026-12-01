import { createFileRoute } from "@tanstack/react-router";
import { SectionHub } from "@/components/section-links";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/accounts")({
  head: () => pageHead("Accounts", "EduNexus fee receipts and online fee payment."),
  component: () => <SectionHub slug="accounts" />,
});
