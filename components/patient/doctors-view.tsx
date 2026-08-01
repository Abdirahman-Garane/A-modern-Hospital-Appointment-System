"use client";

import * as React from "react";
import Link from "next/link";
import { BadgeCheck, DollarSign, Stethoscope } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { AvailabilityBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { SPECIALIZATIONS } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import type { DoctorWithProfile } from "@/types";

export function DoctorsListView({ doctors }: { doctors: DoctorWithProfile[] }) {
  const [search, setSearch] = React.useState("");
  const [specialization, setSpecialization] = React.useState("All");
  const debounced = useDebounce(search, 200);

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    return doctors.filter((d) => {
      if (!d.profile) return false;
      const matchesSpec = specialization === "All" || d.specialization === specialization;
      if (!q) return matchesSpec;
      return (
        matchesSpec &&
        (d.profile.full_name.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q))
      );
    });
  }, [doctors, debounced, specialization]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or specialization…"
          className="w-full sm:max-w-xs"
          aria-label="Search doctors"
        />
        <Select value={specialization} onValueChange={setSpecialization}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All specializations</SelectItem>
            {SPECIALIZATIONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors found"
          description="Try a different search or specialization filter."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doctor) => (
            <Card key={doctor.id}>
              <CardContent className="flex h-full flex-col gap-4 p-5">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={doctor.profile.full_name}
                    src={doctor.profile.avatar_url}
                    className="size-12 text-base"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <h3 className="truncate font-medium">
                        {doctor.profile.full_name}
                      </h3>
                      <BadgeCheck className="size-4 shrink-0 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {doctor.specialization}
                    </p>
                  </div>
                  <AvailabilityBadge status={doctor.availability_status} />
                </div>

                <p className="line-clamp-2 flex-1 text-sm text-muted-foreground">
                  {doctor.bio || "No bio provided yet."}
                </p>

                <div className="flex items-center justify-between border-t pt-3">
                  <div className="flex items-center gap-1.5 text-sm">
                    <DollarSign className="size-4 text-muted-foreground" />
                    <span className="font-medium">
                      {doctor.consultation_fee
                        ? `$${doctor.consultation_fee}`
                        : "Free"}
                    </span>
                  </div>
                  <Button size="sm" asChild>
                    <Link href={`/dashboard/patient/doctors/${doctor.id}`}>
                      Book appointment
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
