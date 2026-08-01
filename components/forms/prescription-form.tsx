"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { prescriptionSchema, type PrescriptionValues } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Prescription, ActionResult } from "@/types";

export function PrescriptionForm({
  action,
  prescription,
  medicalRecordId,
  submitLabel = "Add medicine",
}: {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult | null>;
  prescription?: Prescription | null;
  medicalRecordId: string;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PrescriptionValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      medicine_name: prescription?.medicine_name ?? "",
      dosage: prescription?.dosage ?? "",
      frequency: prescription?.frequency ?? "",
      duration: prescription?.duration ?? "",
      instructions: prescription?.instructions ?? "",
    },
  });

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Saved");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: PrescriptionValues) {
    const fd = new FormData();
    if (prescription) fd.append("id", prescription.id);
    fd.append("medical_record_id", medicalRecordId);
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value));
    });
    React.startTransition(() => formAction(fd));
  }

  const fe = (name: keyof PrescriptionValues) =>
    errors[name]?.message ?? state?.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="medicine_name">Medicine name *</Label>
        <Input id="medicine_name" placeholder="e.g. Amoxicillin 500mg" {...register("medicine_name")} />
        {fe("medicine_name") && (
          <p className="text-xs text-destructive">{fe("medicine_name")}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="dosage">Dosage</Label>
          <Input id="dosage" placeholder="500 mg" {...register("dosage")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="frequency">Frequency</Label>
          <Input id="frequency" placeholder="Twice daily" {...register("frequency")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration">Duration</Label>
          <Input id="duration" placeholder="7 days" {...register("duration")} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="instructions">Instructions</Label>
        <Input id="instructions" placeholder="Take after meals with water" {...register("instructions")} />
      </div>

      <Button type="submit" disabled={pending} size="lg">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
