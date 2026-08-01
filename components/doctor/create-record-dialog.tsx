"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MedicalRecordForm } from "@/components/forms/medical-record-form";
import { createMedicalRecord } from "@/lib/actions/records";
import type { AppointmentWithRelations } from "@/types";

export function CreateRecordDialog({
  appointments,
}: {
  appointments: AppointmentWithRelations[];
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} disabled={appointments.length === 0}>
        <Plus className="size-4" />
        New medical record
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create medical record</DialogTitle>
            <DialogDescription>
              Select a completed appointment and record the diagnosis. The
              appointment will be marked as completed.
            </DialogDescription>
          </DialogHeader>
          <MedicalRecordForm
            action={createMedicalRecord}
            appointments={appointments}
            submitLabel="Create record"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
