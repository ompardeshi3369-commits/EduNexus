import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    ["/auth", "/auth"],
    ["/reset-password", "/reset-password"],
    ["/dashboard", "/_authenticated/dashboard/"],
    ["/faculty", "/_authenticated/faculty"],
    ["/faculty/modules/timetable", "/_authenticated/faculty_/modules/$slug"],
    ["/faculty/modules/timesheet", "/_authenticated/faculty_/modules/$slug"],
    ["/faculty/modules/resource-sharing", "/_authenticated/faculty_/modules/$slug"],
    ["/dashboard/modules/resource-sharing", "/_authenticated/dashboard/modules/resource-sharing"],
    ["/dashboard/modules/my-time-table", "/_authenticated/dashboard/modules/my-time-table"],
    ["/dashboard/modules/attendance", "/_authenticated/dashboard/modules/attendance"],
    ["/dashboard/modules/assignment", "/_authenticated/dashboard/modules/assignment"],
    ["/dashboard/modules/examination", "/_authenticated/dashboard/modules/examination"],
  ])("matches %s to its content page", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
