import { CalendarDays, ClipboardList, FileText } from "lucide-react";
import { Avatar } from "@/components/shared/avatar";
import type { MedicalRecordWithRelations } from "@/types";

export function MedicalRecordCard({
  record,
  showDoctor = true,
}: {
  record: MedicalRecordWithRelations;
  showDoctor?: boolean;
}) {
  const appointment = record.appointment;
  const dateLabel = record.created_at
    ? new Date(record.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : appointment?.appointment_date ?? "";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <ClipboardList className="size-4" />
          </span>
          <div className="leading-tight">
            <p className="font-medium">Diagnosis: {record.diagnosis}</p>
            <p className="text-xs text-muted-foreground">
              {dateLabel}
              {appointment && ` · ${appointment.appointment_time}`}
            </p>
          </div>
        </div>
        {showDoctor && record.doctor && (
          <div className="flex items-center gap-2">
            <Avatar
              name={record.doctor.profile.full_name}
              src={record.doctor.profile.avatar_url}
              className="size-6 text-xs"
            />
            <div className="leading-tight">
              <p className="text-sm font-medium">{record.doctor.profile.full_name}</p>
              <p className="text-xs text-muted-foreground">{record.doctor.specialization}</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {record.symptoms && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs font-medium text-muted-foreground">Symptoms</p>
            <p className="mt-1 text-sm">{record.symptoms}</p>
          </div>
        )}
        {record.treatment && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs font-medium text-muted-foreground">Treatment</p>
            <p className="mt-1 text-sm">{record.treatment}</p>
          </div>
        )}
        {record.notes && (
          <div className="rounded-lg bg-muted p-3">
            <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <FileText className="size-3" /> Notes
            </p>
            <p className="mt-1 text-sm">{record.notes}</p>
          </div>
        )}
        {!record.symptoms && !record.treatment && !record.notes && (
          <p className="text-sm text-muted-foreground">
            <CalendarDays className="mr-1 inline size-3.5" />
            No additional details recorded.
          </p>
        )}
      </div>
    </div>
  );
}
