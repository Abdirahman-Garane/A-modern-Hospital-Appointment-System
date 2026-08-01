import { cn } from "@/lib/utils";
import { STATUS_STYLES } from "@/lib/constants";
import type { AppointmentStatus } from "@/types";

export function StatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) {
  const styles = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        styles.badge,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", styles.dot)} />
      {status}
    </span>
  );
}

export function AvailabilityBadge({
  status,
}: {
  status: "Available" | "Busy" | "On Leave";
}) {
  const styles = {
    Available: { cls: "bg-success/12 text-success dark:bg-success/15", dot: "bg-success" },
    Busy: { cls: "bg-warning/12 text-warning dark:bg-warning/15", dot: "bg-warning" },
    "On Leave": { cls: "bg-destructive/12 text-destructive dark:bg-destructive/15", dot: "bg-destructive" },
  }[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        styles.cls
      )}
    >
      <span className={cn("size-1.5 rounded-full", styles.dot)} />
      {status}
    </span>
  );
}
