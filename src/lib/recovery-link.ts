export type RecoveryLinkState = "recovery" | "invalid" | "none";

/** Reads Supabase recovery parameters from a reset link without trusting ordinary sessions. */
export function readRecoveryLink(hash: string, search: string): RecoveryLinkState {
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
  const searchParams = new URLSearchParams(search);
  if (hashParams.get("error") || hashParams.get("error_code") || searchParams.get("error")) return "invalid";
  if (hashParams.get("type") === "recovery" || searchParams.get("type") === "recovery") return "recovery";
  return "none";
}