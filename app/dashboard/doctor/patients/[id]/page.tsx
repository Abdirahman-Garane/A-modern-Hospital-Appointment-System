import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import {
  getDoctorAppointments,
  getPatientById,
  getPatientHistory,
} from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import { CreateRecordDialog } from "@/components/doctor/create-record-dialog";
import { PrescriptionsManager } from "@/components/doctor/prescriptions-manager";
import { MedicalRecordCard } from "@/components/records/medical-record-card";
import {
  ArrowLeft,
  CalendarDays,
  Droplets,
  Mail,
  Phone,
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
  return { title: `Patient ${id.slice(0, 8)}` };
}

export default async function DoctorPatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["doctor"]);
  const { id } = await params;

  const [patient, history, appointments] = await Promise.all([
    getPatientById(id),
    getPatientHistory(id),
    getDoctorAppointments({ patientId: id }),
  ]);
  if (!patient) notFound();

  const { records } = history;

  // Completed appointments that don't yet have a medical record.
  const recordAppointmentIds = new Set(records.map((r) => r.appointment_id));
  const eligibleForRecord = appointments.filter(
    (a) => a.status === "Completed" && !recordAppointmentIds.has(a.id)
  );

  return (
    <>
      <PageHeader
        title={patient.profile.full_name}
        description={`Patient record · ${patient.profile.email}`}
      >
        <Button variant="outline" asChild>
          <Link href="/dashboard/doctor/patients">
            <ArrowLeft className="size-4" /> Back to patients
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <Avatar
              name={patient.profile.full_name}
              src={patient.profile.avatar_url}
              className="size-20 text-2xl"
            />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{patient.profile.full_name}</h2>
              <p className="text-sm text-muted-foreground">
                {patient.profile.gender ?? "Patient"}
              </p>
            </div>
            {patient.blood_group && (
              <Badge variant="secondary">
                <Droplets className="mr-1 size-3" /> {patient.blood_group}
              </Badge>
            )}
            <div className="w-full space-y-2 border-t pt-4 text-left text-sm">
              <Detail icon={<Mail className="size-3.5" />} label="Email" value={patient.profile.email} />
              <Detail icon={<Phone className="size-3.5" />} label="Phone" value={patient.profile.phone ?? "—"} />
              <Detail
                icon={<CalendarDays className="size-3.5" />}
                label="Date of birth"
                value={patient.date_of_birth ?? "—"}
              />
              <Detail
                icon={<Phone className="size-3.5" />}
                label="Emergency contact"
                value={patient.emergency_contact ?? "—"}
              />
            </div>
            {patient.address && (
              <p className="text-xs text-muted-foreground">{patient.address}</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Appointments</CardTitle>
              <CreateRecordDialog appointments={eligibleForRecord} />
            </CardHeader>
            <CardContent>
              {appointments.length > 0 ? (
                <AppointmentsTable
                  appointments={appointments}
                  role="doctor"
                  context="doctor"
                />
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No appointments with this patient.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Medical history</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {records.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No medical records yet. Complete an appointment and create the
                  first record.
                </p>
              ) : (
                records.map((record) => (
                  <div key={record.id} className="space-y-3 rounded-xl border p-4">
                    <MedicalRecordCard record={record} showDoctor={false} />
                    <PrescriptionsManager
                      recordId={record.id}
                      prescriptions={record.prescriptions}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-muted-foreground">
      <span>{icon}</span>
      <span className="min-w-0 flex-1 truncate">
        <span className="mr-1 text-xs">{label}:</span>
        <span className="font-medium text-foreground">{value}</span>
      </span>
    </div>
  );
}
