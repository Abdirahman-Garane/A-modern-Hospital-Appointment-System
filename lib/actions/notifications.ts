"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types";

export type FormState = ActionResult | null;

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const profile = await requireRole(["admin", "doctor", "patient"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", profile.id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard", "layout");
  return { success: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const profile = await requireRole(["admin", "doctor", "patient"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", profile.id)
    .eq("is_read", false);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard", "layout");
  return { success: true };
}
