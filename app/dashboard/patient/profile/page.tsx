import { requireRole, getPatientProfile } from "@/lib/auth";
import { PageHeader } from "@/components/shared/empty-state";
import { ProfileForm } from "@/components/forms/profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HeartPulse, UserRound } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PatientProfilePage() {
  const profile = await requireRole(["patient"]);
  const patient = await getPatientProfile();

  return (
    <>
      <PageHeader
        title="My Profile"
        description="Manage your personal information."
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
            <ProfileForm profile={profile} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HeartPulse className="size-4 text-muted-foreground" /> Medical
              details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {patient ? (
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Date of birth" value={patient.date_of_birth ?? "—"} />
                <div className="space-y-1">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Blood group
                  </dt>
                  <dd>
                    {patient.blood_group ? (
                      <Badge variant="secondary">{patient.blood_group}</Badge>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <Field
                  label="Emergency contact"
                  value={patient.emergency_contact ?? "—"}
                />
                <Field label="Address" value={patient.address ?? "—"} />
              </dl>
            ) : (
              <p className="py-10 text-center text-muted-foreground">
                Patient profile not found.
              </p>
            )}
            <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
              Medical details are managed by the hospital. Contact reception to
              update them.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
