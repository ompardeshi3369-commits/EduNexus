export function canManageStaff(roles: readonly string[]) {
  return roles.includes("admin");
}
export function canRemoveAdmin(adminCount: number, targetIsAdmin: boolean) {
  return !targetIsAdmin || adminCount > 1;
}