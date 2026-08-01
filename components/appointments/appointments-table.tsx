"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, CheckCheck, X } from "lucide-react";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { updateAppointmentStatus } from "@/lib/actions/appointments";
import { cancelAppointment } from "@/lib/actions/appointments";
import { adminUpdateAppointmentStatus } from "@/lib/actions/admin";
import type { AppointmentWithRelations, Role, ActionResult } from "@/types";
import { cn } from "@/lib/utils";

export function AppointmentsTable({
  appointments,
  role,
  context,
}: {
  appointments: AppointmentWithRelations[];
  role: Role;
  context?: "admin" | "doctor" | "patient";
}) {
  const ctx = context ?? role;
  const [busy, setBusy] = React.useState<string | null>(null);

  async function run(id: string, fn: () => Promise<ActionResult>) {
    setBusy(id);
    const res = await fn();
    if (!res.success) toast.error(res.error);
    else toast.success(res.message ?? "Updated");
    setBusy(null);
  }

  if (appointments.length === 0) {
    return null;
  }

  return (
    <TooltipProvider>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead className="whitespace-nowrap">Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead className="max-w-[180px]">Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((appt) => (
              <TableRow key={appt.id}>
                <TableCell>
                  <Link
                    href={
                      ctx === "admin"
                        ? `/dashboard/admin/patients/${appt.patient_id}`
                        : ctx === "doctor"
                          ? `/dashboard/doctor/patients/${appt.patient_id}`
                          : `/dashboard/patient/doctors/${appt.doctor_id}`
                    }
                    className="flex items-center gap-2.5 hover:underline"
                  >
                    <Avatar
                      name={appt.patient?.profile?.full_name ?? "?"}
                      src={appt.patient?.profile?.avatar_url}
                      className="size-7 text-xs"
                    />
                    <span className="font-medium">
                      {appt.patient?.profile?.full_name ?? "Patient"}
                    </span>
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      name={appt.doctor?.profile?.full_name ?? "?"}
                      src={appt.doctor?.profile?.avatar_url}
                      className="size-7 text-xs"
                    />
                    <div className="leading-tight">
                      <p className="font-medium">
                        {appt.doctor?.profile?.full_name ?? "Doctor"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {appt.doctor?.specialization}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {appt.appointment_date}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {appt.appointment_time}
                </TableCell>
                <TableCell className="max-w-[180px] truncate text-muted-foreground">
                  {appt.reason ?? "—"}
                </TableCell>
                <TableCell>
                  <StatusBadge status={appt.status} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <AppointmentActions
                      appointment={appt}
                      role={role}
                      ctx={ctx}
                      busy={busy === appt.id}
                      onAction={(fn) => run(appt.id, fn)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}

function AppointmentActions({
  appointment,
  role,
  ctx,
  busy,
  onAction,
}: {
  appointment: AppointmentWithRelations;
  role: Role;
  ctx: "admin" | "doctor" | "patient";
  busy: boolean;
  onAction: (fn: () => Promise<ActionResult>) => void;
}) {
  const status = appointment.status;

  if (ctx === "doctor") {
    return (
      <div className="flex items-center justify-end gap-1">
        {status === "Pending" && (
          <>
            <ActionButton
              busy={busy}
              label="Accept"
              icon={<Check className="size-3.5" />}
              variant="default"
              onClick={() =>
                onAction(() => updateAppointmentStatus(appointment.id, "Accepted"))
              }
            />
            <ActionButton
              busy={busy}
              label="Reject"
              icon={<X className="size-3.5" />}
              variant="destructive"
              onClick={() =>
                onAction(() => updateAppointmentStatus(appointment.id, "Rejected"))
              }
            />
          </>
        )}
        {status === "Accepted" && (
          <ActionButton
            busy={busy}
            label="Complete"
            icon={<CheckCheck className="size-3.5" />}
            variant="default"
            onClick={() =>
              onAction(() => updateAppointmentStatus(appointment.id, "Completed"))
            }
          />
        )}
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/doctor/patients/${appointment.patient_id}`}>
            View patient
          </Link>
        </Button>
      </div>
    );
  }

  if (ctx === "patient") {
    return (
      <div className="flex items-center justify-end gap-1">
        {(status === "Pending" || status === "Accepted") && (
          <ActionButton
            busy={busy}
            label="Cancel"
            icon={<X className="size-3.5" />}
            variant="destructive"
            onClick={() => onAction(() => cancelAppointment(appointment.id))}
          />
        )}
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/patient/doctors/${appointment.doctor_id}`}>
            View doctor
          </Link>
        </Button>
      </div>
    );
  }

  // admin
  return (
    <div className="flex items-center justify-end gap-1">
      {status === "Pending" && (
        <>
          <ActionButton
            busy={busy}
            label="Approve"
            icon={<Check className="size-3.5" />}
            variant="default"
            onClick={() =>
              onAction(() => adminUpdateAppointmentStatus(appointment.id, "Accepted"))
            }
          />
          <ActionButton
            busy={busy}
            label="Cancel"
            icon={<X className="size-3.5" />}
            variant="destructive"
            onClick={() =>
              onAction(() => adminUpdateAppointmentStatus(appointment.id, "Cancelled"))
            }
          />
        </>
      )}
      {role === "admin" && (
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/admin/patients/${appointment.patient_id}`}>
            View patient
          </Link>
        </Button>
      )}
    </div>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  variant,
  busy,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant: "default" | "destructive" | "outline";
  busy: boolean;
}) {
  return (
    <Button
      size="sm"
      variant={variant}
      onClick={onClick}
      disabled={busy}
      className={cn(busy && "opacity-60")}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
