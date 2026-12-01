import { Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LibraryBig } from "lucide-react";
import { ModulePage } from "@/components/module-page";
import { ResourceLibrary } from "@/components/resource-library";
import { useMe } from "@/hooks/use-me";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/resource-sharing")({
  head: () => pageHead("Resource Sharing", "Access your EduNexus faculty notes, presentations, images and class study materials."),
  component: StudentResources,
});

function StudentResources() {
  const me = useMe();
  return <ModulePage title="Resource Sharing" subtitle="Notes, presentations and files from your faculty" icon={LibraryBig}>
    {me.user && <Suspense fallback={<p className="py-8 text-muted-foreground">Loading your study materials…</p>}><ResourceLibrary userId={me.user.id} division={me.profile?.division ?? null} /></Suspense>}
  </ModulePage>;
}