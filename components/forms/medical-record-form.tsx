"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { medicalRecordSchema, type MedicalRecordValues } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppointmentWithRelations, MedicalRecordWithRelations, ActionResult } from "@/types";

export function MedicalRecordForm({
  action,
  record,
  appointments,
  submitLabel = "Save record",
}: {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult | null>;
  record?: MedicalRecordWithRelations | null;
  appointments?: AppointmentWithRelations[];
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<MedicalRecordValues>({
    resolver: zodResolver(medicalRecordSchema),
    defaultValues: {
      appointment_id: record?.appointment_id ?? "",
      diagnosis: record?.diagnosis ?? "",
      symptoms: record?.symptoms ?? "",
      treatment: record?.treatment ?? "",
      notes: record?.notes ?? "",
    },
  });

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Saved");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: MedicalRecordValues) {
    const fd = new FormData();
    if (record) fd.append("id", record.id);
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value));
    });
    React.startTransition(() => formAction(fd));
  }

  const fe = (name: keyof MedicalRecordValues) =>
    errors[name]?.message ?? state?.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {!record && appointments && (
        <div className="space-y-2">
          <Label>Appointment *</Label>
          <Select onValueChange={(v) => setValue("appointment_id", v, { shouldValidate: true })}>
            <SelectTrigger>
              <SelectValue placeholder="Select a completed appointment" />
            </SelectTrigger>
            <SelectContent>
              {appointments.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.appointment_date} · {a.appointment_time} —{" "}
                  {a.patient?.profile.full_name ?? "Patient"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fe("appointment_id") && (
            <p className="text-xs text-destructive">{fe("appointment_id")}</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="diagnosis">Diagnosis *</Label>
        <Input id="diagnosis" placeholder="e.g. Acute sinusitis" {...register("diagnosis")} />
        {fe("diagnosis") && <p className="text-xs text-destructive">{fe("diagnosis")}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="symptoms">Symptoms</Label>
        <Textarea id="symptoms" rows={3} placeholder="Symptoms reported by the patient…" {...register("symptoms")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="treatment">Treatment plan</Label>
        <Textarea id="treatment" rows={4} placeholder="Treatment, procedures, referrals…" {...register("treatment")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={3} placeholder="Additional clinical notes…" {...register("notes")} />
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto" size="lg">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
