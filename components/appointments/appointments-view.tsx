"use client";

import * as React from "react";
import { SearchX } from "lucide-react";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import { SearchInput, StatusFilterTabs } from "@/components/shared/search-input";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APPOINTMENT_STATUSES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import type { AppointmentWithRelations, Role } from "@/types";

export function AppointmentsView({
  appointments,
  mode,
  pageSize = 10,
}: {
  appointments: AppointmentWithRelations[];
  mode: "admin" | "doctor" | "patient";
  pageSize?: number;
}) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("All");
  const [date, setDate] = React.useState("");
  const [doctorId, setDoctorId] = React.useState("All");
  const [patientId, setPatientId] = React.useState("All");
  const [page, setPage] = React.useState(1);
  const debouncedSearch = useDebounce(search, 250);

  const role: Role = mode;

  const doctors = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const a of appointments) {
      if (a.doctor) map.set(a.doctor_id, a.doctor.profile.full_name);
    }
    return Array.from(map.entries());
  }, [appointments]);

  const patients = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const a of appointments) {
      if (a.patient?.profile) map.set(a.patient_id, a.patient.profile.full_name);
    }
    return Array.from(map.entries());
  }, [appointments]);

  const filtered = React.useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return appointments.filter((a) => {
      if (status !== "All" && a.status !== status) return false;
      if (date && a.appointment_date !== date) return false;
      if (doctorId !== "All" && a.doctor_id !== doctorId) return false;
      if (patientId !== "All" && a.patient_id !== patientId) return false;
      if (q) {
        const hay = [
          a.patient?.profile.full_name ?? "",
          a.doctor?.profile.full_name ?? "",
          a.reason ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, status, date, doctorId, patientId, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);

  function changeFilter<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search patient, doctor or reason…"
          aria-label="Search appointments"
        />
        <StatusFilterTabs
          value={status}
          onChange={changeFilter(setStatus)}
          options={["All", ...APPOINTMENT_STATUSES]}
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => changeFilter(setDate)(e.target.value)}
            />
          </div>
          {mode === "admin" && (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs">Doctor</Label>
                <Select value={doctorId} onValueChange={changeFilter(setDoctorId)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All doctors</SelectItem>
                    {doctors.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Patient</Label>
                <Select value={patientId} onValueChange={changeFilter(setPatientId)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All patients</SelectItem>
                    {patients.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>
      </div>

      {rows.length > 0 ? (
        <AppointmentsTable appointments={rows} role={role} context={mode} />
      ) : (
        <EmptyState
          icon={SearchX}
          title="No appointments found"
          description="Try adjusting your filters or booking a new appointment."
        />
      )}

      <Pagination page={current} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
