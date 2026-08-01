import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { roleHome } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getProfile();
  if (profile) redirect(roleHome(profile.role));
  redirect("/login");
}
