"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  hospitalSettingsSchema,
  type HospitalSettingsValues,
} from "@/lib/validations";
import { updateHospitalSettings } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { HospitalSetting } from "@/types";

export function SettingsForm({ settings }: { settings: HospitalSetting }) {
  const [state, formAction, pending] = useActionState(updateHospitalSettings, null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HospitalSettingsValues>({
    resolver: zodResolver(hospitalSettingsSchema),
    defaultValues: {
      hospital_name: settings.hospital_name,
      address: settings.address ?? "",
      phone: settings.phone ?? "",
      email: settings.email ?? "",
      opening_time: settings.opening_time ?? "",
      closing_time: settings.closing_time ?? "",
    },
  });

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Saved");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: HospitalSettingsValues) {
    const fd = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value));
    });
    React.startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="hospital_name">Hospital name *</Label>
        <Input id="hospital_name" placeholder="MediCare Pro Hospital" {...register("hospital_name")} />
        {errors.hospital_name && (
          <p className="text-xs text-destructive">{errors.hospital_name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Input id="address" placeholder="Street, city" {...register("address")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" placeholder="+1 555 010 2030" {...register("phone")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="care@hospital.com" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="opening_time">Opening time</Label>
          <Input id="opening_time" type="time" {...register("opening_time")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="closing_time">Closing time</Label>
          <Input id="closing_time" type="time" {...register("closing_time")} />
        </div>
      </div>

      <Button type="submit" disabled={pending} size="lg">
        {pending && <Loader2 className="size-4 animate-spin" />}
        Save settings
      </Button>
    </form>
  );
}
