import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  DoctorProfile,
  Patient,
  Profile,
  Role,
} from "@/types";

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("auth_user_id", user.id)
    .single();
  return data ?? null;
});

export const getDoctorProfile = cache(
  async (): Promise<DoctorProfile | null> => {
    const profile = await getProfile();
    if (!profile || profile.role !== "doctor") return null;
    const supabase = await createClient();
    const { data } = await supabase
      .from("doctor_profiles")
      .select("*")
      .eq("profile_id", profile.id)
      .single();
    return data ?? null;
  }
);

export const getPatientProfile = cache(async (): Promise<Patient | null> => {
  const profile = await getProfile();
  if (!profile || profile.role !== "patient") return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("patients")
    .select("*")
    .eq("profile_id", profile.id)
    .single();
  return data ?? null;
});

/**
 * Returns the logged-in profile or redirects to /login.
 */
export async function requireUser(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  return profile;
}

export async function requireRole(roles: Role[]): Promise<Profile> {
  const profile = await requireUser();
  if (!roles.includes(profile.role)) {
    redirect(roleHome(profile.role));
  }
  return profile;
}

export function roleHome(role: Role): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "doctor":
      return "/dashboard/doctor";
    default:
      return "/dashboard/patient";
  }
}
