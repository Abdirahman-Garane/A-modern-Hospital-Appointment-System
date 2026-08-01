"use client";

import * as React from "react";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarDays, Loader2 } from "lucide-react";
import { appointmentSchema, type AppointmentValues } from "@/lib/validations";
import { bookAppointment, type FormState } from "@/lib/actions/appointments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TIME_SLOTS } from "@/lib/constants";
import { cn } from "@/lib/utils";

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function BookingForm({ doctorId }: { doctorId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    bookAppointment,
    null
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AppointmentValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { doctor_id: doctorId, appointment_date: todayStr(), appointment_time: "", reason: "" },
  });

  const date = watch("appointment_date");
  const time = watch("appointment_time");

  const [booked, setBooked] = React.useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = React.useState(false);

  React.useEffect(() => {
    if (!date) return;
    setLoadingSlots(true);
    setBooked([]);
    const controller = new AbortController();
    fetch(`/api/appointments/slots?doctor_id=${doctorId}&date=${date}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => setBooked((data.booked as string[]) ?? []))
      .catch(() => setBooked([]))
      .finally(() => setLoadingSlots(false));
    return () => controller.abort();
  }, [date, doctorId]);

  React.useEffect(() => {
    if (!state) return;
    if (state.success) toast.success(state.message ?? "Appointment booked");
    else toast.error(state.error);
  }, [state]);

  function onSubmit(values: AppointmentValues) {
    const fd = new FormData();
    fd.append("doctor_id", values.doctor_id);
    fd.append("appointment_date", values.appointment_date);
    fd.append("appointment_time", values.appointment_time);
    fd.append("reason", values.reason ?? "");
    React.startTransition(() => formAction(fd));
  }

  const fe = (name: keyof AppointmentValues) =>
    errors[name]?.message ?? state?.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <input type="hidden" {...register("doctor_id")} />

      <div className="space-y-2">
        <Label htmlFor="appointment_date">Date</Label>
        <div className="relative">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="appointment_date"
            type="date"
            min={todayStr()}
            className="pl-9"
            {...register("appointment_date")}
          />
        </div>
        {fe("appointment_date") && (
          <p className="text-xs text-destructive">{fe("appointment_date")}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Available time slots</Label>
        {loadingSlots ? (
          <div className="flex h-12 items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading availability…
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {TIME_SLOTS.map((slot) => {
              const isBooked = booked.includes(slot);
              const isSelected = time === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={isBooked}
                  onClick={() => setValue("appointment_time", slot, { shouldValidate: true })}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-xs font-medium transition-colors",
                    isBooked
                      ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground/40 line-through"
                      : isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-foreground hover:bg-muted"
                  )}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        )}
        {fe("appointment_time") && (
          <p className="text-xs text-destructive">{fe("appointment_time")}</p>
        )}
        {time && (
          <p className="text-xs text-muted-foreground">
            You&apos;ll receive a confirmation once the doctor accepts.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="reason">Reason for visit (optional)</Label>
        <Textarea
          id="reason"
          rows={3}
          placeholder="Briefly describe your symptoms or reason…"
          {...register("reason")}
        />
        {fe("reason") && <p className="text-xs text-destructive">{fe("reason")}</p>}
      </div>

      <Button
        type="submit"
        disabled={pending || !time || loadingSlots}
        className="w-full"
        size="lg"
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        Request appointment
      </Button>
    </form>
  );
}
