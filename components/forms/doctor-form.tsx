"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { doctorSchema, type DoctorValues } from "@/lib/validations";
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
import { SPECIALIZATIONS } from "@/lib/constants";
import type { DoctorWithProfile } from "@/types";

export function DoctorForm({
  action,
  doctor,
  submitLabel = "Save",
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  doctor?: DoctorWithProfile | null;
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
  } = useForm<DoctorValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      fullName: doctor?.profile.full_name ?? "",
      email: doctor?.profile.email ?? "",
      phone: doctor?.profile.phone ?? "",
      gender: doctor?.profile.gender ?? "",
      specialization: doctor?.specialization ?? "General Medicine",
      qualification: doctor?.qualification ?? "",
      experience_years: doctor?.experience_years ?? undefined,
      consultation_fee: doctor?.consultation_fee ?? undefined,
      bio: doctor?.bio ?? "",
      availability_status: doctor?.availability_status ?? "Available",
    },
  });

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Saved");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: DoctorValues) {
    const fd = new FormData();
    if (doctor) fd.append("id", doctor.id);
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value));
    });
    React.startTransition(() => formAction(fd));
  }

  const fe = (name: keyof DoctorValues) =>
    errors[name]?.message ?? state?.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name *</Label>
          <Input id="fullName" placeholder="Dr. Jane Smith" {...register("fullName")} />
          {fe("fullName") && <p className="text-xs text-destructive">{fe("fullName")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            placeholder="jane@hospital.com"
            disabled={!!doctor}
            {...register("email")}
          />
          {fe("email") && <p className="text-xs text-destructive">{fe("email")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" placeholder="+1 555 000 0000" {...register("phone")} />
          {fe("phone") && <p className="text-xs text-destructive">{fe("phone")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <Select
            defaultValue={doctor?.profile.gender ?? undefined}
            onValueChange={(v) => setValue("gender", v as DoctorValues["gender"], { shouldValidate: true })}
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
          <Label htmlFor="specialization">Specialization *</Label>
          <Select
            defaultValue={doctor?.specialization ?? "General Medicine"}
            onValueChange={(v) => setValue("specialization", v, { shouldValidate: true })}
          >
            <SelectTrigger id="specialization">
              <SelectValue placeholder="Select specialization" />
            </SelectTrigger>
            <SelectContent>
              {SPECIALIZATIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fe("specialization") && (
            <p className="text-xs text-destructive">{fe("specialization")}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="qualification">Qualification</Label>
          <Input id="qualification" placeholder="MD, Fellowship in Cardiology" {...register("qualification")} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="experience_years">Experience (years)</Label>
            <Input
              id="experience_years"
              type="number"
              min={0}
              max={60}
              placeholder="10"
              {...register("experience_years")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="consultation_fee">Consultation fee ($)</Label>
            <Input
              id="consultation_fee"
              type="number"
              min={0}
              step="0.01"
              placeholder="50"
              {...register("consultation_fee")}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="availability_status">Availability</Label>
          <Select
            defaultValue={doctor?.availability_status ?? "Available"}
            onValueChange={(v) => setValue("availability_status", v as DoctorValues["availability_status"], { shouldValidate: true })}
          >
            <SelectTrigger id="availability_status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Available">Available</SelectItem>
              <SelectItem value="Busy">Busy</SelectItem>
              <SelectItem value="On Leave">On Leave</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          rows={4}
          placeholder="Short professional summary shown to patients…"
          {...register("bio")}
        />
        {fe("bio") && <p className="text-xs text-destructive">{fe("bio")}</p>}
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto" size="lg">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
