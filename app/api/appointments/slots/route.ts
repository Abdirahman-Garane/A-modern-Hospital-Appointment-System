import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const doctorId = request.nextUrl.searchParams.get("doctor_id");
  const date = request.nextUrl.searchParams.get("date");
  if (!doctorId || !date) {
    return NextResponse.json({ error: "Missing doctor_id or date" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booked_slots", {
    p_doctor_id: doctorId,
    p_date: date,
  });

  return NextResponse.json({
    booked: ((data ?? []) as { slot: string }[]).map((row) => row.slot),
  });
}
