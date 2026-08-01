import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getDoctorById } from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { AvailabilityBadge } from "@/components/shared/status-badge";
import { BookingForm } from "@/components/forms/booking-form";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  DollarSign,
  GraduationCap,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PatientDoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["patient"]);
  const { id } = await params;
  const doctor = await getDoctorById(id);
  if (!doctor) notFound();

  return (
    <>
      <PageHeader
        title={doctor.profile.full_name}
        description={`${doctor.specialization} · ${doctor.qualification ?? "Qualified specialist"}`}
      >
        <Button variant="outline" asChild>
          <Link href="/dashboard/patient/doctors">
            <ArrowLeft className="size-4" /> All doctors
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start">
            <Avatar
              name={doctor.profile.full_name}
              src={doctor.profile.avatar_url}
              className="size-20 text-2xl"
            />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">
                  {doctor.profile.full_name}
                </h2>
                <BadgeCheck className="size-4 text-muted-foreground" />
                <AvailabilityBadge status={doctor.availability_status} />
              </div>
              <p className="text-sm text-muted-foreground">
                {doctor.bio ||
                  "This doctor has not added a bio yet. Book an appointment to get started."}
              </p>
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
                <InfoChip
                  icon={<GraduationCap className="size-4" />}
                  label="Qualification"
                  value={doctor.qualification || "—"}
                />
                <InfoChip
                  icon={<Timer className="size-4" />}
                  label="Experience"
                  value={doctor.experience_years ? `${doctor.experience_years} years` : "—"}
                />
                <InfoChip
                  icon={<DollarSign className="size-4" />}
                  label="Consultation fee"
                  value={doctor.consultation_fee ? `$${doctor.consultation_fee}` : "Free"}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4 text-muted-foreground" /> Book
              appointment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BookingForm doctorId={doctor.id} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function InfoChip({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-muted p-3 text-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon} {label}
      </div>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}
