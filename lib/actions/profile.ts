"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  doctorSchema,
  flattenZodError,
  profileSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

export type FormState = ActionResult | null;

async function uploadAvatar(file: File, userId: string) {
  if (!file || file.size === 0 || !file.type.startsWith("image/")) return null;
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Avatar image must be under 2MB");
  }
  const ext = file.name.split(".").pop() || "png";
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const bytes = await file.arrayBuffer();

  const supabase = await createClient();
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, bytes, { contentType: file.type, upsert: true });

  if (error) throw new Error(error.message);

  const { data: urlData } = supabase.storage
    .from("avatars")
    .getPublicUrl(path);
  return urlData.publicUrl;
}

export async function updateProfile(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["admin", "doctor", "patient"]);

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    gender: formData.get("gender"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();

  let avatarUrl: string | null = null;
  try {
    const avatar = formData.get("avatar") as File | null;
    if (avatar) {
      avatarUrl = await uploadAvatar(avatar, user!.id);
    }
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const payload: Record<string, unknown> = {
    full_name: parsed.data.fullName,
    phone: parsed.data.phone || null,
    gender: parsed.data.gender || null,
  };
  if (avatarUrl) payload.avatar_url = avatarUrl;

  const { error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", profile.id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard", "layout");

  return { success: true, message: "Profile updated" };
}

export async function updateDoctorProfile(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const profile = await requireRole(["doctor"]);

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
    return {
      success: false,
      error: "Please fix the highlighted fields",
      fieldErrors: flattenZodError(parsed.error),
    };
  }

  const supabase = await createClient();

  const { data: doctorRow, error: fetchErr } = await supabase
    .from("doctor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (fetchErr || !doctorRow) {
    return { success: false, error: "Doctor profile not found" };
  }

  const data = parsed.data;
  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      full_name: data.fullName,
      phone: data.phone || null,
      gender: data.gender || null,
    })
    .eq("id", profile.id);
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
    .eq("id", doctorRow.id);
  if (updateErr) return { success: false, error: updateErr.message };

  revalidatePath("/dashboard/doctor", "layout");
  revalidatePath("/dashboard/admin/doctors");

  return { success: true, message: "Doctor profile updated" };
}
