import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getDoctorById, getAppointments } from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { AvailabilityBadge } from "@/components/shared/status-badge";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import {
  ArrowLeft,
  BadgeDollarSign,
  GraduationCap,
  Mail,
  Phone,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return { title: `Doctor ${id.slice(0, 8)}` };
}

export default async function AdminDoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["admin"]);
  const { id } = await params;
  const doctor = await getDoctorById(id);
  if (!doctor) notFound();

  const appointments = await getAppointments({ doctorId: id, limit: 8 });

  return (
    <>
      <PageHeader
        title={doctor.profile.full_name}
        description={`Doctor profile · ${doctor.specialization}`}
      >
        <Button variant="outline" asChild>
          <Link href="/dashboard/admin/doctors">
            <ArrowLeft className="size-4" /> Back to doctors
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <Avatar
              name={doctor.profile.full_name}
              src={doctor.profile.avatar_url}
              className="size-20 text-2xl"
            />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{doctor.profile.full_name}</h2>
              <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
            </div>
            <AvailabilityBadge status={doctor.availability_status} />
            {doctor.qualification && <Badge variant="secondary">{doctor.qualification}</Badge>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoRow icon={<Mail className="size-4" />} label="Email" value={doctor.profile.email} />
              <InfoRow icon={<Phone className="size-4" />} label="Phone" value={doctor.profile.phone ?? "—"} />
              <InfoRow
                icon={<GraduationCap className="size-4" />}
                label="Experience"
                value={`${doctor.experience_years ?? 0} years`}
              />
              <InfoRow
                icon={<BadgeDollarSign className="size-4" />}
                label="Consultation fee"
                value={
                  doctor.consultation_fee != null
                    ? `$${Number(doctor.consultation_fee).toFixed(2)}`
                    : "—"
                }
              />
            </div>
            {doctor.bio && (
              <div className="rounded-lg bg-muted p-4">
                <p className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Stethoscope className="size-4" /> Bio
                </p>
                <p className="text-sm text-muted-foreground">{doctor.bio}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent appointments</CardTitle>
        </CardHeader>
        <CardContent>
          {appointments.length > 0 ? (
            <AppointmentsTable appointments={appointments} role="admin" context="admin" />
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No appointments assigned to this doctor yet.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
