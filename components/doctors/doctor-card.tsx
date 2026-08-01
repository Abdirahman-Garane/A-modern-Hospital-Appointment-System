import Link from "next/link";
import { CalendarPlus, GraduationCap, Stethoscope } from "lucide-react";
import { Avatar } from "@/components/shared/avatar";
import { AvailabilityBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { DoctorWithProfile } from "@/types";

export function DoctorCard({
  doctor,
  showBook = false,
  href,
}: {
  doctor: DoctorWithProfile;
  showBook?: boolean;
  href?: string;
}) {
  const linkHref = href ?? `/dashboard/patient/doctors/${doctor.id}`;

  return (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardContent className="flex h-full flex-col p-5">
        <div className="flex items-start gap-3">
          <Avatar
            name={doctor.profile.full_name}
            src={doctor.profile.avatar_url}
            className="size-12 text-base"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate font-semibold">
                <Link href={linkHref} className="hover:underline">
                  {doctor.profile.full_name}
                </Link>
              </p>
              <AvailabilityBadge status={doctor.availability_status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Stethoscope className="size-3.5" />
                {doctor.specialization}
              </span>
              {doctor.experience_years != null && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="size-3.5" />
                  {doctor.experience_years} yrs
                </span>
              )}
            </div>
          </div>
        </div>

        {doctor.qualification && (
          <Badge variant="secondary" className="mt-3 w-fit">
            {doctor.qualification}
          </Badge>
        )}

        {doctor.bio && (
          <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted-foreground">
            {doctor.bio}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t pt-4">
          <div>
            <p className="text-xs text-muted-foreground">Consultation fee</p>
            <p className="font-semibold">
              {doctor.consultation_fee != null
                ? `$${Number(doctor.consultation_fee).toFixed(2)}`
                : "—"}
            </p>
          </div>
          {showBook && (
            <Link
              href={`/dashboard/patient/doctors/${doctor.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-foreground/80"
            >
              <CalendarPlus className="size-4" />
              Book
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
