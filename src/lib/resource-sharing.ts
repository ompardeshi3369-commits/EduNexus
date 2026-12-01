import { z } from "zod";

export const resourceSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(160),
  description: z.string().trim().max(2000),
  subject: z.string().trim().min(1, "Choose a subject").max(160),
  division: z.enum(["ALL", "A", "B", "C", "D"]),
});

export function resourceVisibleToStudent(resourceDivision: string, profileDivision: string | null) {
  return resourceDivision === "ALL" || resourceDivision === profileDivision;
}

export function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180) || "file";
}

export function fileSizeLabel(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}