"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { patientSchema, type PatientValues } from "@/lib/validations";
import type { FormState } from "@/lib/actions/admin";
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
import { BLOOD_GROUPS } from "@/lib/constants";
import type { PatientWithProfile } from "@/types";

export function PatientForm({
  action,
  patient,
  submitLabel = "Save changes",
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  patient: PatientWithProfile;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    null
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PatientValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      fullName: patient.profile.full_name ?? "",
      email: patient.profile.email ?? "",
      phone: patient.profile.phone ?? "",
      gender: patient.profile.gender ?? "",
      date_of_birth: patient.date_of_birth ?? "",
      blood_group: patient.blood_group ?? undefined,
      emergency_contact: patient.emergency_contact ?? "",
      address: patient.address ?? "",
    },
  });

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Saved");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: PatientValues) {
    const fd = new FormData();
    fd.append("id", patient.id);
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value));
    });
    React.startTransition(() => formAction(fd));
  }

  const fe = (name: keyof PatientValues) =>
    errors[name]?.message ?? state?.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name *</Label>
          <Input id="fullName" placeholder="John Doe" {...register("fullName")} />
          {fe("fullName") && <p className="text-xs text-destructive">{fe("fullName")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" disabled {...register("email")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" placeholder="+1 555 000 0000" {...register("phone")} />
          {fe("phone") && <p className="text-xs text-destructive">{fe("phone")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <Select
            defaultValue={patient.profile.gender ?? undefined}
            onValueChange={(v) => setValue("gender", v as PatientValues["gender"], { shouldValidate: true })}
          >
            <SelectTrigger id="gender">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="date_of_birth">Date of birth</Label>
          <Input id="date_of_birth" type="date" {...register("date_of_birth")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="blood_group">Blood group</Label>
          <Select
            defaultValue={patient.blood_group ?? undefined}
            onValueChange={(v) => setValue("blood_group", v as PatientValues["blood_group"], { shouldValidate: true })}
          >
            <SelectTrigger id="blood_group">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="emergency_contact">Emergency contact</Label>
          <Input id="emergency_contact" type="tel" placeholder="+1 555 000 0000" {...register("emergency_contact")} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Textarea id="address" rows={3} placeholder="Street, city…" {...register("address")} />
        {fe("address") && <p className="text-xs text-destructive">{fe("address")}</p>}
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto" size="lg">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
