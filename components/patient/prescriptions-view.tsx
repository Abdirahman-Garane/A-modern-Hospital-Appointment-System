"use client";

import * as React from "react";
import { Pill } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDebounce } from "@/hooks/use-debounce";
import type {
  MedicalRecordWithRelations,
  Prescription,
} from "@/types";

export function PrescriptionsView({
  prescriptions,
}: {
  prescriptions: (Prescription & { record: MedicalRecordWithRelations })[];
}) {
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 200);

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return prescriptions;
    return prescriptions.filter(
      (p) =>
        p.medicine_name.toLowerCase().includes(q) ||
        p.record?.doctor?.profile.full_name.toLowerCase().includes(q)
    );
  }, [prescriptions, debounced]);

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search medications…"
        className="w-full sm:max-w-xs"
        aria-label="Search prescriptions"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No prescriptions"
          description="Prescriptions from your doctors will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((prescription) => (
            <Card key={prescription.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Pill className="size-4 text-muted-foreground" />
                  {prescription.medicine_name}
                </CardTitle>
                <Badge variant="secondary">Active</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge variant="outline">Dosage: {prescription.dosage}</Badge>
                  <Badge variant="outline">Frequency: {prescription.frequency}</Badge>
                  {prescription.duration && (
                    <Badge variant="outline">Duration: {prescription.duration}</Badge>
                  )}
                </div>
                {prescription.instructions && (
                  <p className="text-sm text-muted-foreground">
                    {prescription.instructions}
                  </p>
                )}
                {prescription.record?.doctor && (
                  <div className="flex items-center gap-2 border-t pt-3 text-sm">
                    <Avatar
                      name={prescription.record.doctor.profile.full_name}
                      src={prescription.record.doctor.profile.avatar_url}
                      className="size-6 text-xs"
                    />
                    <span className="text-muted-foreground">
                      Prescribed by{" "}
                      <span className="font-medium text-foreground">
                        {prescription.record.doctor.profile.full_name}
                      </span>
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
