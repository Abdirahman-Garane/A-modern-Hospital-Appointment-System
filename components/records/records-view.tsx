"use client";

import * as React from "react";
import { ClipboardList, Pill } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { MedicalRecordCard } from "@/components/records/medical-record-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useDebounce } from "@/hooks/use-debounce";
import type { MedicalRecordWithRelations } from "@/types";

export function RecordsView({
  records,
  showPatient = false,
}: {
  records: MedicalRecordWithRelations[];
  showPatient?: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("All");
  const debounced = useDebounce(search, 200);

  const statuses = ["All", "Pending", "Accepted", "Completed", "Cancelled"];

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    return records.filter((r) => {
      const matchesStatus =
        status === "All" || r.appointment?.status === status;
      if (!q) return matchesStatus;
      return (
        matchesStatus &&
        (r.diagnosis.toLowerCase().includes(q) ||
          r.appointment?.reason?.toLowerCase().includes(q) ||
          r.patient?.profile.full_name.toLowerCase().includes(q) ||
          r.doctor?.profile.full_name.toLowerCase().includes(q))
      );
    });
  }, [records, debounced, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search records…"
          className="w-full sm:max-w-xs"
          aria-label="Search records"
        />
        <div className="ml-auto flex flex-wrap gap-1.5">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
                (status === s
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted")
              }
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No medical records"
          description="Records created during consultations will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((record) => (
            <Card key={record.id}>
              <CardContent className="space-y-3 p-4">
                <MedicalRecordCard
                  record={record}
                  showDoctor={!showPatient}
                />
                <div className="border-t pt-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Pill className="size-3.5" /> Prescriptions
                  </div>
                  {record.prescriptions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {record.prescriptions.map((p) => (
                        <Badge key={p.id} variant="secondary">
                          {p.medicine_name} · {p.dosage} · {p.frequency}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No prescriptions for this record.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
