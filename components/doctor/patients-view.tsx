"use client";

import * as React from "react";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useDebounce } from "@/hooks/use-debounce";
import type { PatientWithProfile } from "@/types";

export function DoctorPatientsView({
  patients,
}: {
  patients: PatientWithProfile[];
}) {
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 200);

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        (p.profile?.full_name ?? "").toLowerCase().includes(q) ||
        (p.profile?.email ?? "").toLowerCase().includes(q)
    );
  }, [patients, debounced]);

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search your patients…"
        className="w-full sm:max-w-xs"
        aria-label="Search patients"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No patients yet"
          description="Patients appear here once they book an appointment with you."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((patient) => (
            <Card key={patient.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar
                  name={patient.profile?.full_name ?? "Patient"}
                  src={patient.profile?.avatar_url}
                  className="size-10"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/dashboard/doctor/patients/${patient.id}`}
                    className="truncate font-medium hover:underline"
                  >
                    {patient.profile?.full_name ?? "Patient"}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {patient.profile?.email}
                  </p>
                </div>
                {patient.blood_group && (
                  <Badge variant="secondary">{patient.blood_group}</Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
