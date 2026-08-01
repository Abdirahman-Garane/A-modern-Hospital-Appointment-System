"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { roleHome } from "@/lib/auth";
import {
  loginSchema,
  registerSchema,
  flattenZodError,
} from "@/lib/validations";

export type AuthState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | null;

export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: flattenZodError(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: error.message };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("auth_user_id", data.user.id)
    .single();

  redirect(roleHome(profile?.role ?? "patient"));
}

export async function register(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    phone: formData.get("phone"),
    gender: formData.get("gender"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { fieldErrors: flattenZodError(parsed.error) };
  }

  // Never allow public self-signup as admin.
  const role = parsed.data.role === "admin" ? "patient" : parsed.data.role;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone ?? null,
        gender: parsed.data.gender ?? null,
        role,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // No session means email confirmation is required before signing in.
  if (data.session) {
    redirect(`/login?registered=1`);
  }
  redirect(`/login?confirm=1&email=${encodeURIComponent(parsed.data.email)}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
