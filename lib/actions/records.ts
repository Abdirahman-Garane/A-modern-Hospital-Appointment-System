"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  flattenZodError,
  medicalRecordSchema,
  prescriptionSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

export type FormState = ActionResult | null;

/** Verifies the current doctor is the doctor assigned to the appointment. */
async function assertDoctorOwnsAppointment(
  appointmentId: string,
  doctorProfileId: string
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, doctor_id, patient_id, status")
    .eq("id", appointmentId)
    .single();
  if (error || !data) throw new Error("Appointment not found");
  if (data.doctor_id !== doctorProfileId) {
    throw new Error("You can only manage your own appointments");
  }
  return data;
}

export async function createMedicalRecord(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["doctor"]);

  const parsed = medicalRecordSchema.safeParse({
    appointment_id: formData.get("appointment_id"),
    diagnosis: formData.get("diagnosis"),
    symptoms: formData.get("symptoms"),
    treatment: formData.get("treatment"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!doctorRow) return { success: false, error: "Doctor profile not found" };

  try {
    const appointment = await assertDoctorOwnsAppointment(
      parsed.data.appointment_id,
      doctorRow.id
    );

    const { error: existingErr } = await supabase
      .from("medical_records")
      .select("id")
      .eq("appointment_id", parsed.data.appointment_id)
      .maybeSingle();
    if (existingErr) return { success: false, error: existingErr.message };

    const { error } = await supabase.from("medical_records").insert({
      appointment_id: parsed.data.appointment_id,
      patient_id: appointment.patient_id,
      doctor_id: doctorRow.id,
      diagnosis: parsed.data.diagnosis,
      symptoms: parsed.data.symptoms || null,
      treatment: parsed.data.treatment || null,
      notes: parsed.data.notes || null,
    });
    if (error) return { success: false, error: error.message };

    // Mark the appointment as completed alongside the record.
    await supabase
      .from("appointments")
      .update({ status: "Completed" })
      .eq("id", parsed.data.appointment_id);
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  revalidatePath("/dashboard/doctor/records");
  revalidatePath("/dashboard/doctor", "layout");
  revalidatePath("/dashboard/patient/records");

  return { success: true, message: "Medical record created" };
}

export async function updateMedicalRecord(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["doctor"]);

  const id = formData.get("id") as string;
  const parsed = medicalRecordSchema.safeParse({
    appointment_id: formData.get("appointment_id"),
    diagnosis: formData.get("diagnosis"),
    symptoms: formData.get("symptoms"),
    treatment: formData.get("treatment"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!doctorRow) return { success: false, error: "Doctor profile not found" };

  const { error } = await supabase
    .from("medical_records")
    .update({
      diagnosis: parsed.data.diagnosis,
      symptoms: parsed.data.symptoms || null,
      treatment: parsed.data.treatment || null,
      notes: parsed.data.notes || null,
    })
    .eq("id", id)
    .eq("doctor_id", doctorRow.id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/doctor/records");
  revalidatePath("/dashboard/patient/records");

  return { success: true, message: "Medical record updated" };
}

export async function deleteMedicalRecord(id: string): Promise<ActionResult> {
  await requireRole(["doctor"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("medical_records")
    .delete()
    .eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/doctor/records");
  return { success: true, message: "Medical record deleted" };
}

/* --------------------------- Prescriptions --------------------------- */

export async function addPrescription(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["doctor"]);

  const parsed = prescriptionSchema.safeParse({
    medicine_name: formData.get("medicine_name"),
    dosage: formData.get("dosage"),
    frequency: formData.get("frequency"),
    duration: formData.get("duration"),
    instructions: formData.get("instructions"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const medicalRecordId = formData.get("medical_record_id") as string;
  if (!medicalRecordId) return { success: false, error: "Missing medical record" };

  const supabase = await createClient();
  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!doctorRow) return { success: false, error: "Doctor profile not found" };

  // Ensure the record belongs to the doctor (RLS enforces this too).
  const { error: insertErr } = await supabase.from("prescriptions").insert({
    medical_record_id: medicalRecordId,
    medicine_name: parsed.data.medicine_name,
    dosage: parsed.data.dosage || null,
    frequency: parsed.data.frequency || null,
    duration: parsed.data.duration || null,
    instructions: parsed.data.instructions || null,
  });
  if (insertErr) return { success: false, error: insertErr.message };

  revalidatePath("/dashboard/doctor/records");
  revalidatePath("/dashboard/patient/prescriptions");

  return { success: true, message: "Prescription added" };
}

export async function updatePrescription(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireRole(["doctor"]);
  const id = formData.get("id") as string;
  const parsed = prescriptionSchema.safeParse({
    medicine_name: formData.get("medicine_name"),
    dosage: formData.get("dosage"),
    frequency: formData.get("frequency"),
    duration: formData.get("duration"),
    instructions: formData.get("instructions"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("prescriptions")
    .update({
      medicine_name: parsed.data.medicine_name,
      dosage: parsed.data.dosage || null,
      frequency: parsed.data.frequency || null,
      duration: parsed.data.duration || null,
      instructions: parsed.data.instructions || null,
    })
    .eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/doctor/records");
  revalidatePath("/dashboard/patient/prescriptions");

  return { success: true, message: "Prescription updated" };
}

export async function deletePrescription(id: string): Promise<ActionResult> {
  await requireRole(["doctor"]);
  const supabase = await createClient();
  const { error } = await supabase.from("prescriptions").delete().eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/doctor/records");
  revalidatePath("/dashboard/patient/prescriptions");

  return { success: true, message: "Prescription deleted" };
}
