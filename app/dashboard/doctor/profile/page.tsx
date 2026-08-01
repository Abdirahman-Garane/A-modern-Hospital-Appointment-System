import { requireRole, getDoctorProfile } from "@/lib/auth";
import { getDoctorById } from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { DoctorForm } from "@/components/forms/doctor-form";
import { updateDoctorProfile } from "@/lib/actions/profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stethoscope, UserRound } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DoctorProfilePage() {
  await requireRole(["doctor"]);

  const row = await getDoctorProfile();
  const full = row ? await getDoctorById(row.id) : null;

  return (
    <>
      <PageHeader
        title="My Profile"
        description="Update your professional information and availability."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserRound className="size-4 text-muted-foreground" /> Personal
              information
            </CardTitle>
          </CardHeader>
          <CardContent>
            {full ? (
              <DoctorForm
                action={updateDoctorProfile}
                doctor={full}
                submitLabel="Save profile"
              />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Doctor profile not found.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Stethoscope className="size-4 text-muted-foreground" /> Tips
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              Keep your availability status up to date so patients know when
              you are accepting new appointments.
            </p>
            <ul className="list-inside list-disc space-y-2">
              <li>
                <span className="font-medium text-foreground">Available</span>{" "}
                — visible to patients and open for bookings.
              </li>
              <li>
                <span className="font-medium text-foreground">Busy</span> —
                still listed, but patients may prefer others.
              </li>
              <li>
                <span className="font-medium text-foreground">On Leave</span>{" "}
                — hidden from new bookings.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
