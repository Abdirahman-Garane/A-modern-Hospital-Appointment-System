"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Pill, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PrescriptionForm } from "@/components/forms/prescription-form";
import {
  addPrescription,
  deletePrescription,
  updatePrescription,
} from "@/lib/actions/records";
import type { Prescription } from "@/types";

export function PrescriptionsManager({
  recordId,
  prescriptions,
}: {
  recordId: string;
  prescriptions: Prescription[];
}) {
  const [addOpen, setAddOpen] = React.useState(false);
  const [edit, setEdit] = React.useState<Prescription | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Prescription | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deletePrescription(deleteTarget.id);
    setDeleting(false);
    if (!res.success) toast.error(res.error);
    else toast.success(res.message);
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Pill className="size-4" /> Prescriptions
        </h3>
        <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
          <Plus className="size-3.5" /> Add medicine
        </Button>
      </div>

      {prescriptions.length === 0 ? (
        <EmptyState
          compact
          icon={Pill}
          title="No medicines prescribed"
          description="Add medicines to complete this prescription."
        />
      ) : (
        <div className="divide-y rounded-lg border">
          {prescriptions.map((p) => (
            <div key={p.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium">{p.medicine_name}</p>
                <p className="text-xs text-muted-foreground">
                  {[p.dosage, p.frequency, p.duration]
                    .filter(Boolean)
                    .join(" · ") || "No dosage info"}
                </p>
                {p.instructions && (
                  <p className="text-xs text-muted-foreground">{p.instructions}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button variant="ghost" size="xs" onClick={() => setEdit(p)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setDeleteTarget(p)}
                  aria-label={`Delete ${p.medicine_name}`}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add medicine</DialogTitle>
            <DialogDescription>Add a medicine to this prescription.</DialogDescription>
          </DialogHeader>
          <PrescriptionForm
            action={addPrescription}
            medicalRecordId={recordId}
            submitLabel="Add medicine"
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit medicine</DialogTitle>
            <DialogDescription>Update prescription details.</DialogDescription>
          </DialogHeader>
          {edit && (
            <PrescriptionForm
              action={updatePrescription}
              prescription={edit}
              medicalRecordId={recordId}
              submitLabel="Save changes"
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove medicine?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove {deleteTarget?.medicine_name} from the prescription.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
