import { useState } from "react";
import { GraduationCap, Camera } from "lucide-react";
import { cn } from "@/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

const SIZE_CLASSES: Record<AvatarSize, { container: string; text: string; icon: string }> = {
  xs: { container: "h-6 w-6", text: "text-[10px]", icon: "h-3 w-3" },
  sm: { container: "h-8 w-8", text: "text-xs", icon: "h-4 w-4" },
  md: { container: "h-10 w-10", text: "text-sm", icon: "h-5 w-5" },
  lg: { container: "h-12 w-12", text: "text-base", icon: "h-6 w-6" },
  xl: { container: "h-20 w-20", text: "text-2xl", icon: "h-10 w-10" },
  "2xl": { container: "h-28 w-28", text: "text-3xl", icon: "h-14 w-14" },
};

export function UserAvatar({
  avatarUrl,
  initials,
  size = "md",
  className,
  editable = false,
  onEditClick,
}: {
  avatarUrl?: string | null | undefined;
  initials?: string | undefined;
  size?: AvatarSize | undefined;
  className?: string | undefined;
  editable?: boolean | undefined;
  onEditClick?: (() => void) | undefined;
}) {
  const [imgError, setImgError] = useState(false);
  const s = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;

  const showImage = !!avatarUrl && !imgError;

  return (
    <div
      onClick={editable ? onEditClick : undefined}
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full font-bold select-none transition-all duration-300",
        s.container,
        editable && "cursor-pointer group hover:ring-4 hover:ring-primary/40",
        className
      )}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt={initials || "User photo"}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center bg-gradient-to-br from-primary via-primary/85 to-primary-glow text-primary-foreground font-semibold shadow-inner",
            s.text
          )}
        >
          {initials || <GraduationCap className={s.icon} />}
        </div>
      )}

      {editable && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
          <Camera className={cn("text-white drop-shadow-md", size === "2xl" ? "h-8 w-8" : "h-5 w-5")} />
        </div>
      )}
    </div>
  );
}
