"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  doctorSchema,
  flattenZodError,
  hospitalSettingsSchema,
  patientSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

function tempPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `Mc${s}!2`;
}

export type FormState = ActionResult | null;

/* ------------------------------ Doctors ------------------------------ */

export async function createDoctor(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireRole(["admin"]);

  const parsed = doctorSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    gender: formData.get("gender"),
    specialization: formData.get("specialization"),
    qualification: formData.get("qualification"),
    experience_years: formData.get("experience_years"),
    consultation_fee: formData.get("consultation_fee"),
    bio: formData.get("bio"),
    availability_status: formData.get("availability_status"),
  });
  if (!parsed.success) {
    return { success: false, error: "Please fix the highlighted fields", fieldErrors: flattenZodError(parsed.error) };
  }

  const data = parsed.data;
  const password = tempPassword();

  const adminClient = createAdminClient();
  const { data: userData, error: userErr } = await adminClient.auth.admin.createUser({
    email: data.email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: data.fullName,
      phone: data.phone || null,
      gender: data.gender || null,
      role: "doctor",
    },
  });

  if (userErr) {
    return { success: false, error: userErr.message };
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("auth_user_id", userData.user.id)
    .single();

  if (!profile) {
    return { success: false, error: "Profile creation failed. Check the auth trigger ran." };
  }

  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();

  const { error: updateErr } = await supabase
    .from("doctor_profiles")
    .update({
      specialization: data.specialization,
      qualification: data.qualification || null,
      experience_years: data.experience_years ?? null,
      consultation_fee: data.consultation_fee ?? null,
      bio: data.bio || null,
      availability_status: data.availability_status ?? "Available",
    })
    .eq("id", doctorRow?.id);

  if (updateErr) {
    return { success: false, error: updateErr.message };
  }

  await supabase.rpc("log_audit", { p_action: `Created doctor ${data.fullName}`, p_module: "doctors" });
  revalidatePath("/dashboard/admin/doctors");
  revalidatePath("/dashboard/admin", "layout");

  return {
    success: true,
    message: `Doctor account created. Temporary password: ${password}`,
  };
}

export async function updateDoctor(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireRole(["admin"]);

  const id = formData.get("id") as string;
  if (!id) return { success: false, error: "Missing doctor id" };

  const parsed = doctorSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    gender: formData.get("gender"),
    specialization: formData.get("specialization"),
    qualification: formData.get("qualification"),
    experience_years: formData.get("experience_years"),
    consultation_fee: formData.get("consultation_fee"),
    bio: formData.get("bio"),
    availability_status: formData.get("availability_status"),
  });
  if (!parsed.success) {
    return { success: false, error: "Please fix the highlighted fields", fieldErrors: flattenZodError(parsed.error) };
  }

  const data = parsed.data;
  const supabase = await createClient();

  const { data: doctorRow, error: fetchErr } = await supabase
    .from("doctor_profiles")
    .select("id, profile_id")
    .eq("id", id)
    .single();
  if (fetchErr || !doctorRow) return { success: false, error: "Doctor not found" };

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      full_name: data.fullName,
      phone: data.phone || null,
      gender: data.gender || null,
    })
    .eq("id", doctorRow.profile_id);
  if (profileErr) return { success: false, error: profileErr.message };

  const { error: updateErr } = await supabase
    .from("doctor_profiles")
    .update({
      specialization: data.specialization,
      qualification: data.qualification || null,
      experience_years: data.experience_years ?? null,
      consultation_fee: data.consultation_fee ?? null,
      bio: data.bio || null,
      availability_status: data.availability_status ?? "Available",
    })
    .eq("id", id);
  if (updateErr) return { success: false, error: updateErr.message };

  await supabase.rpc("log_audit", { p_action: `Updated doctor ${data.fullName}`, p_module: "doctors" });
  revalidatePath("/dashboard/admin/doctors");
  revalidatePath("/dashboard/admin", "layout");

  return { success: true, message: "Doctor updated successfully" };
}

export async function deleteDoctor(doctorId: string): Promise<ActionResult> {
  await requireRole(["admin"]);

  const supabase = await createClient();
  const { data: doctorRow } = await supabase
    .from("doctor_profiles")
    .select("profile_id, profile:profiles(auth_user_id, full_name)")
    .eq("id", doctorId)
    .single();

  if (doctorRow) {
    const profileRel = doctorRow.profile as unknown as
      | { auth_user_id: string; full_name: string }
      | undefined;
    if (profileRel?.auth_user_id) {
      const adminClient = createAdminClient();
      const { error: userErr } = await adminClient.auth.admin.deleteUser(
        profileRel.auth_user_id
      );
      if (userErr) return { success: false, error: userErr.message };
    }
  }

  await supabase.rpc("log_audit", {
    p_action: `Deleted doctor ${(doctorRow?.profile as unknown as { full_name?: string })?.full_name ?? doctorId}`,
    p_module: "doctors",
  });
  revalidatePath("/dashboard/admin/doctors");
  revalidatePath("/dashboard/admin", "layout");

  return { success: true, message: "Doctor deleted successfully" };
}

/* ------------------------------ Patients ----------------------------- */

export async function updatePatient(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["admin", "patient"]);

  const id = formData.get("id") as string;
  if (!id) return { success: false, error: "Missing patient id" };

  const parsed = patientSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    gender: formData.get("gender"),
    date_of_birth: formData.get("date_of_birth"),
    blood_group: formData.get("blood_group"),
    emergency_contact: formData.get("emergency_contact"),
    address: formData.get("address"),
  });
  if (!parsed.success) {
    return { success: false, error: "Please fix the highlighted fields", fieldErrors: flattenZodError(parsed.error) };
  }

  const data = parsed.data;
  const supabase = await createClient();

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id, profile_id")
    .eq("id", id)
    .single();
  if (!patientRow) return { success: false, error: "Patient not found" };

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      full_name: data.fullName,
      phone: data.phone || null,
      gender: data.gender || null,
    })
    .eq("id", patientRow.profile_id);
  if (profileErr) return { success: false, error: profileErr.message };

  const { error: updateErr } = await supabase
    .from("patients")
    .update({
      date_of_birth: data.date_of_birth || null,
      blood_group: data.blood_group || null,
      emergency_contact: data.emergency_contact || null,
      address: data.address || null,
    })
    .eq("id", id);
  if (updateErr) return { success: false, error: updateErr.message };

  if (profile.role === "admin") {
    await supabase.rpc("log_audit", {
      p_action: `Updated patient ${data.fullName}`,
      p_module: "patients",
    });
  }

  revalidatePath("/dashboard/patient/profile");
  revalidatePath("/dashboard/admin/patients");
  revalidatePath("/dashboard/patient", "layout");

  return { success: true, message: "Patient information updated" };
}

export async function deletePatient(patientId: string): Promise<ActionResult> {
  await requireRole(["admin"]);

  const supabase = await createClient();
  const { data: patientRow } = await supabase
    .from("patients")
    .select("profile_id, profile:profiles(auth_user_id, full_name)")
    .eq("id", patientId)
    .single();

  if (patientRow) {
    const profileRel = patientRow.profile as unknown as
      | { auth_user_id: string; full_name: string }
      | undefined;
    if (profileRel?.auth_user_id) {
      const adminClient = createAdminClient();
      const { error: userErr } = await adminClient.auth.admin.deleteUser(
        profileRel.auth_user_id
      );
      if (userErr) return { success: false, error: userErr.message };
    }
  }

  await supabase.rpc("log_audit", {
    p_action: `Deleted patient ${(patientRow?.profile as unknown as { full_name?: string })?.full_name ?? patientId}`,
    p_module: "patients",
  });
  revalidatePath("/dashboard/admin/patients");
  revalidatePath("/dashboard/admin", "layout");

  return { success: true, message: "Patient deleted successfully" };
}

/* ---------------------------- Appointments --------------------------- */

export async function adminUpdateAppointmentStatus(
  appointmentId: string,
  status: "Accepted" | "Rejected" | "Cancelled"
): Promise<ActionResult> {
  await requireRole(["admin"]);

  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", appointmentId);
  if (error) return { success: false, error: error.message };

  await supabase.rpc("log_audit", {
    p_action: `Set appointment ${appointmentId} to ${status}`,
    p_module: "appointments",
  });
  revalidatePath("/dashboard/admin/appointments");

  return { success: true, message: `Appointment ${status.toLowerCase()}` };
}

/* ---------------------------- Settings ------------------------------- */

export async function updateHospitalSettings(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireRole(["admin"]);

  const parsed = hospitalSettingsSchema.safeParse({
    hospital_name: formData.get("hospital_name"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    opening_time: formData.get("opening_time"),
    closing_time: formData.get("closing_time"),
  });
  if (!parsed.success) {
    return { success: false, error: "Please fix the highlighted fields", fieldErrors: flattenZodError(parsed.error) };
  }

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("hospital_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  const payload = {
    hospital_name: parsed.data.hospital_name,
    address: parsed.data.address || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    opening_time: parsed.data.opening_time || null,
    closing_time: parsed.data.closing_time || null,
  };

  let error;
  if (settings?.id) {
    ({ error } = await supabase.from("hospital_settings").update(payload).eq("id", settings.id));
  } else {
    ({ error } = await supabase.from("hospital_settings").insert(payload));
  }
  if (error) return { success: false, error: error.message };

  await supabase.rpc("log_audit", { p_action: "Updated hospital settings", p_module: "settings" });
  revalidatePath("/dashboard/admin/settings");
  revalidatePath("/", "layout");

  return { success: true, message: "Hospital settings updated" };
}

export async function forceLogout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
