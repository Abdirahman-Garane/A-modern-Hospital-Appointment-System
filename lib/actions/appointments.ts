"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { appointmentSchema, flattenZodError } from "@/lib/validations";
import type { ActionResult } from "@/types";

export type FormState = ActionResult | null;

export async function bookAppointment(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["patient"]);

  const parsed = appointmentSchema.safeParse({
    doctor_id: formData.get("doctor_id"),
    appointment_date: formData.get("appointment_date"),
    appointment_time: formData.get("appointment_time"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const { doctor_id, appointment_date, appointment_time, reason } = parsed.data;

  if (new Date(`${appointment_date}T00:00:00`) < new Date(today())) {
    return { success: false, error: "You cannot book appointments in the past" };
  }

  const supabase = await createClient();

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!patientRow) return { success: false, error: "Patient profile not found" };

  // Doctor must exist and be available.
  const { data: doctor } = await supabase
    .from("doctor_profiles")
    .select("id, availability_status")
    .eq("id", doctor_id)
    .maybeSingle();
  if (!doctor) return { success: false, error: "Doctor not found" };
  if (doctor.availability_status === "On Leave") {
    return { success: false, error: "This doctor is currently on leave" };
  }

  // Duplicate / overlap checks.
  const { data: conflicts } = await supabase
    .from("appointments")
    .select("id, doctor_id, patient_id")
    .eq("appointment_date", appointment_date)
    .eq("appointment_time", appointment_time)
    .in("status", ["Pending", "Accepted"]);

  const sameDoctor = (conflicts ?? []).find((a) => a.doctor_id === doctor_id);
  if (sameDoctor) {
    return {
      success: false,
      error: "This doctor already has an appointment at that date and time",
    };
  }
  const samePatient = (conflicts ?? []).find((a) => a.patient_id === patientRow.id);
  if (samePatient) {
    return {
      success: false,
      error: "You already have an appointment booked at that date and time",
    };
  }

  const { error } = await supabase.from("appointments").insert({
    patient_id: patientRow.id,
    doctor_id,
    appointment_date,
    appointment_time,
    reason: reason || null,
    status: "Pending",
  });

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "That time slot was just taken. Please pick another time.",
      };
    }
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard/patient/appointments");
  revalidatePath("/dashboard/patient", "layout");

  return { success: true, message: "Appointment requested successfully" };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: "Accepted" | "Rejected" | "Completed"
): Promise<ActionResult> {
  const profile = await requireRole(["doctor"]);

  const supabase = await createClient();
  const { data: appointment, error: fetchErr } = await supabase
    .from("appointments")
    .select("id, doctor_id, status")
    .eq("id", appointmentId)
    .single();
  if (fetchErr || !appointment) {
    return { success: false, error: "Appointment not found" };
  }

  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!doctorRow || doctorRow.id !== appointment.doctor_id) {
    return { success: false, error: "You can only manage your own appointments" };
  }

  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", appointmentId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/doctor/appointments");
  revalidatePath("/dashboard/doctor", "layout");

  return { success: true, message: `Appointment marked as ${status}` };
}

export async function cancelAppointment(appointmentId: string): Promise<ActionResult> {
  const profile = await requireRole(["patient"]);

  const supabase = await createClient();
  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!patientRow) return { success: false, error: "Patient profile not found" };

  const { data: appointment } = await supabase
    .from("appointments")
    .select("id, patient_id, status")
    .eq("id", appointmentId)
    .single();
  if (!appointment) return { success: false, error: "Appointment not found" };
  if (appointment.patient_id !== patientRow.id) {
    return { success: false, error: "You can only cancel your own appointments" };
  }
  if (["Completed", "Cancelled", "Rejected"].includes(appointment.status)) {
    return { success: false, error: "This appointment cannot be cancelled" };
  }

  const { error } = await supabase
    .from("appointments")
    .update({ status: "Cancelled" })
    .eq("id", appointmentId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/patient/appointments");
  revalidatePath("/dashboard/patient", "layout");

  return { success: true, message: "Appointment cancelled" };
}
