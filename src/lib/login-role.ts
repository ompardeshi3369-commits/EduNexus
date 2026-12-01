export type LoginRole = "student" | "faculty" | "admin";
export function approvedLoginRole(roles: readonly string[]): LoginRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("faculty")) return "faculty";
  if (roles.includes("student")) return "student";
  return null;
}
export function matchesLoginRole(selected: LoginRole, roles: readonly string[]) {
  return approvedLoginRole(roles) === selected;
}